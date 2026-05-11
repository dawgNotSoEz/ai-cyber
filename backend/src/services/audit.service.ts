import type { AuditAction } from "@prisma/client";
import type { Request } from "express";
import { prisma } from "../config/prisma.js";

export async function audit(req: Request, action: AuditAction, entityType: string, entityId?: string, newValues?: unknown, oldValues?: unknown) {
  await prisma.auditLog.create({
    data: {
      userId: req.user?.id,
      action,
      entityType,
      entityId,
      newValues: newValues as object,
      oldValues: oldValues as object,
      ipAddress: req.ip,
      userAgent: req.get("user-agent")
    }
  });
}
