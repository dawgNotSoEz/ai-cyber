import { Router } from "express";
import { RoleName } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { userUpdateSchema } from "../validators/schemas.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ok } from "../utils/api.js";
import { audit } from "../services/audit.service.js";

export const userRouter = Router();
userRouter.use(requireAuth);

userRouter.get(
  "/",
  requireRole(RoleName.ADMIN),
  asyncHandler(async (_req, res) => {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, email: true, fullName: true, organization: true, role: true, roleRef: true, isActive: true, emailVerified: true, lastLoginAt: true, createdAt: true }
    });
    return ok(res, users);
  })
);

userRouter.put(
  "/:id",
  validate(userUpdateSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const isSelf = req.user!.id === id;
    const isAdmin = req.user!.role === RoleName.ADMIN;
    if (!isSelf && !isAdmin) return res.status(403).json({ success: false, error: { code: "FORBIDDEN", message: "Cannot edit another user" } });
    const data = { ...req.body };
    if (!isAdmin) {
      delete data.role;
      delete data.isActive;
    }
    if (data.role) {
      const role = await prisma.role.findUnique({ where: { name: data.role } });
      data.roleId = role?.id ?? null;
    }
    const user = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, fullName: true, organization: true, role: true, isActive: true, updatedAt: true }
    });
    await audit(req, data.role ? "CHANGE_ROLE" : "UPDATE_PROFILE", "User", user.id, user);
    return ok(res, user, "User updated");
  })
);
