import { Router } from "express";
import { RoleName } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ok } from "../utils/api.js";

export const auditRouter = Router();
auditRouter.use(requireAuth, requireRole(RoleName.ADMIN));

auditRouter.get(
  "/logs",
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Math.min(Number(req.query.limit ?? 50), 100);
    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { createdAt: "desc" }, include: { user: { select: { id: true, fullName: true } } } }),
      prisma.auditLog.count()
    ]);
    return ok(res, { data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  })
);
