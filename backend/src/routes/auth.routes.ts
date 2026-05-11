import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { validate } from "../middleware/validate.js";
import { registerSchema, loginSchema, resetPasswordSchema } from "../validators/schemas.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError, created, ok } from "../utils/api.js";
import { hashSecret, compareSecret, randomToken } from "../utils/crypto.js";
import { signAccessToken, signRefreshToken } from "../services/token.service.js";
import { requireAuth } from "../middleware/auth.js";
import { audit } from "../services/audit.service.js";
import { demoLogin, isDatabaseUnavailable } from "../services/demoStore.service.js";

export const authRouter = Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: true });

authRouter.post(
  "/register",
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { fullName, email, password, organization } = req.body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ApiError(409, "CONFLICT", "Email is already registered");
    const reporterRole = await prisma.role.findUnique({ where: { name: "REPORTER" } });

    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        organization,
        roleId: reporterRole?.id,
        passwordHash: await hashSecret(password),
        emailVerificationToken: randomToken()
      },
      select: { id: true, email: true, fullName: true, organization: true, role: true, emailVerified: true, createdAt: true }
    });
    req.user = { id: user.id, email: user.email, role: user.role };
    await audit(req, "REGISTER", "User", user.id);
    return created(res, user, "Registration successful. Email verification token generated for SMTP delivery.");
  })
);

authRouter.post(
  "/login",
  loginLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    let user;
    try {
      user = await prisma.user.findUnique({ where: { email } });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      const demoUser = demoLogin(email, password);
      if (!demoUser) throw new ApiError(401, "UNAUTHORIZED", "Invalid credentials");
      const authUser = { id: demoUser.id, email: demoUser.email, role: demoUser.role };
      const accessToken = signAccessToken(authUser);
      return ok(res, { user: authUser, accessToken, tokenType: "Bearer", expiresIn: 900, demoMode: true }, "Login successful in demo mode");
    }
    if (!user || !user.isActive) throw new ApiError(401, "UNAUTHORIZED", "Invalid credentials");
    if (user.lockedUntil && user.lockedUntil > new Date()) throw new ApiError(423, "ACCOUNT_LOCKED", "Account temporarily locked");

    const valid = await compareSecret(password, user.passwordHash);
    if (!valid) {
      const failedLoginAttempts = user.failedLoginAttempts + 1;
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts, lockedUntil: failedLoginAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null }
      });
      throw new ApiError(401, "UNAUTHORIZED", "Invalid credentials");
    }

    const authUser = { id: user.id, email: user.email, role: user.role };
    const accessToken = signAccessToken(authUser);
    const refreshToken = signRefreshToken(user.id);
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: 0, lockedUntil: null, lastLoginAt: new Date(), refreshTokenHash: await bcrypt.hash(refreshToken, 12) }
    });
    req.user = authUser;
    await audit(req, "LOGIN", "User", user.id);
    res.cookie("refresh_token", refreshToken, { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: "strict", maxAge: 7 * 24 * 60 * 60 * 1000 });
    return ok(res, { user: authUser, accessToken, tokenType: "Bearer", expiresIn: 900 }, "Login successful");
  })
);

authRouter.post(
  "/refresh-token",
  asyncHandler(async (req, res) => {
    const refreshToken = req.cookies.refresh_token ?? req.body.refreshToken;
    if (!refreshToken) throw new ApiError(401, "UNAUTHORIZED", "Refresh token required");
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string };
    const user = await prisma.user.findUnique({ where: { id: payload.userId } });
    if (!user?.refreshTokenHash || !(await bcrypt.compare(refreshToken, user.refreshTokenHash))) throw new ApiError(401, "UNAUTHORIZED", "Invalid refresh token");
    const accessToken = signAccessToken({ id: user.id, email: user.email, role: user.role });
    return ok(res, { accessToken, tokenType: "Bearer", expiresIn: 900 }, "Token refreshed");
  })
);

authRouter.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    await prisma.user.update({ where: { id: req.user!.id }, data: { refreshTokenHash: null } });
    await audit(req, "LOGOUT", "User", req.user!.id);
    res.clearCookie("refresh_token");
    return ok(res, null, "Logged out successfully");
  })
);

authRouter.post(
  "/forgot-password",
  asyncHandler(async (req, res) => {
    const email = String(req.body.email ?? "").toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordResetOtpHash: await bcrypt.hash(otp, 12), passwordResetExpires: new Date(Date.now() + 10 * 60 * 1000) }
      });
      console.info(`Password reset OTP for ${email}: ${otp}`);
    }
    return ok(res, null, "If the email exists, a reset OTP has been sent.");
  })
);

authRouter.post(
  "/reset-password",
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (!user?.passwordResetOtpHash || !user.passwordResetExpires || user.passwordResetExpires < new Date()) {
      throw new ApiError(400, "INVALID_RESET_TOKEN", "Invalid or expired password reset OTP");
    }
    const valid = await bcrypt.compare(req.body.otp, user.passwordResetOtpHash);
    if (!valid) throw new ApiError(400, "INVALID_RESET_TOKEN", "Invalid or expired password reset OTP");
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: await hashSecret(req.body.password),
        passwordResetOtpHash: null,
        passwordResetExpires: null,
        refreshTokenHash: null
      }
    });
    req.user = { id: user.id, email: user.email, role: user.role };
    await audit(req, "UPDATE_PROFILE", "User", user.id);
    return ok(res, null, "Password reset successfully");
  })
);

authRouter.get(
  "/verify-email/:token",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findFirst({ where: { emailVerificationToken: String(req.params.token) } });
    if (!user) throw new ApiError(400, "INVALID_VERIFICATION_TOKEN", "Invalid email verification token");
    const verified = await prisma.user.update({
      where: { id: user.id },
      data: { emailVerified: true, emailVerificationToken: null },
      select: { id: true, email: true, emailVerified: true }
    });
    return ok(res, verified, "Email verified successfully");
  })
);
