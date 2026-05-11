import { Router } from "express";
import { IncidentStatus, RoleName } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { assignSchema, incidentCreateSchema, incidentUpdateSchema, statusSchema } from "../validators/schemas.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError, created, ok } from "../utils/api.js";
import { analyzeText } from "../services/ai.service.js";
import { audit } from "../services/audit.service.js";
import { addDemoIncident, demoIncidents, isDatabaseUnavailable, listDemoIncidents } from "../services/demoStore.service.js";

export const incidentRouter = Router();
incidentRouter.use(requireAuth);

async function nextIncidentId() {
  const year = new Date().getFullYear();
  const count = await prisma.incident.count({ where: { incidentId: { startsWith: `INC-${year}-` } } });
  return `INC-${year}-${String(count + 1).padStart(5, "0")}`;
}

const allowedTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  REPORTED: [IncidentStatus.UNDER_REVIEW, IncidentStatus.CLOSED],
  UNDER_REVIEW: [IncidentStatus.INVESTIGATING, IncidentStatus.CLOSED],
  INVESTIGATING: [IncidentStatus.CONTAINED, IncidentStatus.CLOSED],
  CONTAINED: [IncidentStatus.RESOLVED, IncidentStatus.CLOSED],
  RESOLVED: [IncidentStatus.CLOSED],
  CLOSED: []
};

incidentRouter.post(
  "/",
  validate(incidentCreateSchema),
  asyncHandler(async (req, res) => {
    const ai = analyzeText(req.body.title, req.body.description);
    try {
      const incident = await prisma.incident.create({
      data: {
        incidentId: await nextIncidentId(),
        title: req.body.title,
        description: req.body.description,
        category: req.body.category ?? ai.classification,
        severity: req.body.severity ?? ai.predictedSeverity,
        riskScore: ai.riskScore,
        createdById: req.user!.id,
        aiReports: { create: ai }
      },
      include: { aiReports: true, createdBy: { select: { id: true, fullName: true } }, assignedAnalyst: { select: { id: true, fullName: true } } }
    });
      await audit(req, "CREATE_INCIDENT", "Incident", incident.id, incident);
      return created(res, incident, "Incident created and analyzed");
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      return created(res, addDemoIncident(req.body), "Incident created in demo mode");
    }
  })
);

incidentRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page ?? 1);
    const limit = Math.min(Number(req.query.limit ?? 20), 100);
    const where: Record<string, unknown> = {};
    for (const key of ["severity", "status", "category", "assignedAnalystId"] as const) {
      if (req.query[key]) where[key] = req.query[key];
    }
    if (req.user!.role === RoleName.REPORTER) where.createdById = req.user!.id;
    if (req.query.search) {
      where.OR = [
        { title: { contains: String(req.query.search), mode: "insensitive" } },
        { description: { contains: String(req.query.search), mode: "insensitive" } },
        { incidentId: { contains: String(req.query.search), mode: "insensitive" } }
      ];
    }

    try {
      const [data, total] = await Promise.all([
      prisma.incident.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: { createdBy: { select: { id: true, fullName: true } }, assignedAnalyst: { select: { id: true, fullName: true } } }
      }),
      prisma.incident.count({ where })
      ]);
      return res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      const data = listDemoIncidents(req.query);
      return res.json({ success: true, data, pagination: { page, limit, total: data.length, pages: 1 }, demoMode: true });
    }
  })
);

incidentRouter.get(
  "/search/global",
  asyncHandler(async (req, res) => {
    const q = String(req.query.q ?? req.query.search ?? "");
    const where: Record<string, unknown> = q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { incidentId: { contains: q, mode: "insensitive" } }
          ]
        }
      : {};
    for (const key of ["severity", "status", "category", "assignedAnalystId"] as const) {
      if (req.query[key]) where[key] = req.query[key];
    }
    if (req.user!.role === RoleName.REPORTER) where.createdById = req.user!.id;
    const started = performance.now();
    let incidents;
    try {
      incidents = await prisma.incident.findMany({ where, take: 50, orderBy: { createdAt: "desc" } });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      incidents = listDemoIncidents(req.query);
    }
    return ok(res, { incidents: incidents.map((incident) => ({ ...incident, matchScore: q ? 0.92 : 1 })), totalResults: incidents.length, searchTimeMs: Math.round(performance.now() - started) });
  })
);

incidentRouter.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    let incident;
    try {
      incident = await prisma.incident.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, fullName: true, email: true } },
        assignedAnalyst: { select: { id: true, fullName: true, email: true } },
        evidence: true,
        aiReports: { orderBy: { createdAt: "desc" } },
        auditLogs: { orderBy: { createdAt: "desc" }, take: 20 }
      }
      });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      incident = demoIncidents.find((item) => item.id === id);
    }
    if (!incident) throw new ApiError(404, "NOT_FOUND", "Incident not found");
    if (req.user!.role === RoleName.REPORTER && incident.createdById !== req.user!.id) throw new ApiError(403, "FORBIDDEN", "Cannot view this incident");
    return ok(res, incident);
  })
);

incidentRouter.put(
  "/:id",
  validate(incidentUpdateSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    let old = await prisma.incident.findUnique({ where: { id } });
    if (!old) throw new ApiError(404, "NOT_FOUND", "Incident not found");
    if (req.user!.role === RoleName.REPORTER) throw new ApiError(403, "FORBIDDEN", "Reporters cannot update investigations");
    const data = { ...req.body };
    if (data.status === IncidentStatus.RESOLVED) data.resolvedAt = new Date();
    if (data.status === IncidentStatus.CLOSED) data.closedAt = new Date();
    const incident = await prisma.incident.update({ where: { id }, data });
    await audit(req, "UPDATE_INCIDENT", "Incident", incident.id, incident, old);
    return ok(res, incident, "Incident updated");
  })
);

incidentRouter.put(
  "/:id/assign",
  requireRole(RoleName.ADMIN),
  validate(assignSchema),
  asyncHandler(async (req, res) => {
    const analyst = await prisma.user.findFirst({ where: { id: req.body.assignedAnalystId, role: RoleName.ANALYST } });
    if (!analyst) throw new ApiError(422, "VALIDATION_ERROR", "Assigned user must be an analyst");
    const id = String(req.params.id);
    try {
      const incident = await prisma.incident.update({
        where: { id },
        data: { assignedAnalystId: analyst.id, dueDate: req.body.dueDate ? new Date(req.body.dueDate) : undefined },
        include: { assignedAnalyst: { select: { id: true, fullName: true, email: true } } }
      });
      await prisma.notification.create({
        data: { userId: analyst.id, incidentId: incident.id, type: "INCIDENT_ASSIGNED", title: "Incident assigned", message: `${incident.incidentId} requires investigation` }
      });
      await audit(req, "ASSIGN_INCIDENT", "Incident", incident.id, incident);
      return ok(res, incident, "Incident assigned");
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      return ok(res, demoIncidents.find((item) => item.id === id), "Incident assigned in demo mode");
    }
  })
);

incidentRouter.put(
  "/:id/status",
  requireRole(RoleName.ADMIN, RoleName.ANALYST),
  validate(statusSchema),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    const nextStatus = req.body.status as IncidentStatus;
    try {
      const old = await prisma.incident.findUnique({ where: { id } });
      if (!old) throw new ApiError(404, "NOT_FOUND", "Incident not found");
      const allowed = allowedTransitions[old.status].includes(nextStatus) || req.user!.role === RoleName.ADMIN;
      if (!allowed) throw new ApiError(422, "INVALID_STATUS_TRANSITION", `Cannot transition from ${old.status} to ${nextStatus}`);
      const incident = await prisma.incident.update({
        where: { id },
        data: {
          status: nextStatus,
          investigationNotes: req.body.notes ? `${old.investigationNotes ?? ""}\n${new Date().toISOString()}: ${req.body.notes}`.trim() : old.investigationNotes,
          resolvedAt: nextStatus === IncidentStatus.RESOLVED ? new Date() : old.resolvedAt,
          closedAt: nextStatus === IncidentStatus.CLOSED ? new Date() : old.closedAt
        }
      });
      await audit(req, "UPDATE_INCIDENT", "Incident", incident.id, { status: incident.status, notes: req.body.notes }, { status: old.status });
      return ok(res, incident, "Incident status updated");
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      const demo = demoIncidents.find((item) => item.id === id);
      if (!demo) throw new ApiError(404, "NOT_FOUND", "Incident not found");
      demo.status = nextStatus;
      demo.investigationNotes = req.body.notes ? `${demo.investigationNotes ?? ""}\n${new Date().toISOString()}: ${req.body.notes}`.trim() : demo.investigationNotes;
      return ok(res, demo, "Incident status updated in demo mode");
    }
  })
);

incidentRouter.delete(
  "/:id",
  requireRole(RoleName.ADMIN),
  asyncHandler(async (req, res) => {
    const id = String(req.params.id);
    await prisma.incident.delete({ where: { id } });
    await audit(req, "UPDATE_INCIDENT", "Incident", id);
    return res.status(204).send();
  })
);
