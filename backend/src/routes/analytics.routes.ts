import { Router } from "express";
import { IncidentSeverity, IncidentStatus, RoleName } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ok } from "../utils/api.js";
import { demoStats, isDatabaseUnavailable } from "../services/demoStore.service.js";

export const analyticsRouter = Router();
analyticsRouter.use(requireAuth, requireRole(RoleName.ADMIN, RoleName.ANALYST));

analyticsRouter.get(
  "/stats",
  asyncHandler(async (_req, res) => {
    let total;
    let open;
    let critical;
    let resolved;
    let severityGroups;
    let categoryGroups;
    let analystUsers;
    try {
      [total, open, critical, resolved, severityGroups, categoryGroups, analystUsers] = await Promise.all([
      prisma.incident.count(),
      prisma.incident.count({ where: { status: { notIn: [IncidentStatus.RESOLVED, IncidentStatus.CLOSED] } } }),
      prisma.incident.count({ where: { severity: IncidentSeverity.CRITICAL } }),
      prisma.incident.count({ where: { status: { in: [IncidentStatus.RESOLVED, IncidentStatus.CLOSED] } } }),
      prisma.incident.groupBy({ by: ["severity"], _count: true }),
      prisma.incident.groupBy({ by: ["category"], _count: true }),
      prisma.user.findMany({ where: { role: RoleName.ANALYST }, select: { id: true, fullName: true, assignedIncidents: { select: { status: true, resolvedAt: true, createdAt: true } } } })
      ]);
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      return ok(res, demoStats());
    }

    const analystPerformance = analystUsers.map((user) => {
      const resolvedItems = user.assignedIncidents.filter((incident) => incident.status === IncidentStatus.RESOLVED || incident.status === IncidentStatus.CLOSED);
      const avg =
        resolvedItems.reduce((sum, incident) => sum + ((incident.resolvedAt?.getTime() ?? Date.now()) - incident.createdAt.getTime()) / 36e5, 0) /
        Math.max(1, resolvedItems.length);
      return { id: user.id, name: user.fullName, assigned: user.assignedIncidents.length, resolved: resolvedItems.length, averageTimeHours: Number(avg.toFixed(1)) };
    });

    return ok(res, {
      incidents: { total, open, critical, resolved },
      severityDistribution: Object.fromEntries(severityGroups.map((item) => [item.severity, item._count])),
      categoryDistribution: Object.fromEntries(categoryGroups.map((item) => [item.category, item._count])),
      analystPerformance,
      monthlyTrend: await monthlyTrend()
    });
  })
);

async function monthlyTrend() {
  const since = new Date();
  since.setMonth(since.getMonth() - 6);
  const incidents = await prisma.incident.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, status: true } });
  const buckets = new Map<string, { month: string; created: number; resolved: number }>();
  for (const incident of incidents) {
    const month = incident.createdAt.toISOString().slice(0, 7);
    const bucket = buckets.get(month) ?? { month, created: 0, resolved: 0 };
    bucket.created += 1;
    if (incident.status === IncidentStatus.RESOLVED || incident.status === IncidentStatus.CLOSED) bucket.resolved += 1;
    buckets.set(month, bucket);
  }
  return [...buckets.values()].sort((a, b) => a.month.localeCompare(b.month));
}
