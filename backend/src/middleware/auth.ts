import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { RoleName } from "@prisma/client";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api.js";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) throw new ApiError(401, "UNAUTHORIZED", "Missing access token");

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as Express.User;
    req.user = { id: payload.id, email: payload.email, role: payload.role };
    next();
  } catch {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid or expired access token");
  }
}

export function requireRole(...roles: RoleName[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new ApiError(401, "UNAUTHORIZED", "Authentication required");
    if (!roles.includes(req.user.role)) throw new ApiError(403, "FORBIDDEN", "Insufficient permissions");
    next();
  };
}
