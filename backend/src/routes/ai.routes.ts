import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError, created, ok } from "../utils/api.js";
import { analyzeText } from "../services/ai.service.js";
import { audit } from "../services/audit.service.js";

export const aiRouter = Router();
aiRouter.use(requireAuth);

aiRouter.post(
  "/analyze",
  asyncHandler(async (req, res) => {
    const incident = await prisma.incident.findUnique({ where: { id: req.body.incidentId } });
    if (!incident) throw new ApiError(404, "NOT_FOUND", "Incident not found");
    const ai = analyzeText(incident.title, incident.description);
    const report = await prisma.aIReport.create({ data: { ...ai, incidentId: incident.id } });
    await prisma.incident.update({ where: { id: incident.id }, data: { severity: ai.predictedSeverity, category: ai.classification, riskScore: ai.riskScore } });
    await audit(req, "AI_ANALYSIS", "AIReport", report.id, report);
    return created(res, report, "AI analysis generated");
  })
);

aiRouter.get(
  "/report/:incidentId",
  asyncHandler(async (req, res) => {
    const report = await prisma.aIReport.findFirst({ where: { incidentId: String(req.params.incidentId) }, orderBy: { createdAt: "desc" } });
    if (!report) throw new ApiError(404, "NOT_FOUND", "AI report not found");
    return ok(res, report);
  })
);
