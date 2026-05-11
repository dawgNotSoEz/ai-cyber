import { Router } from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { ApiError, created, ok } from "../utils/api.js";
import { sha256 } from "../utils/crypto.js";
import { audit } from "../services/audit.service.js";
import { addDemoEvidence, demoIncidents, isDatabaseUnavailable } from "../services/demoStore.service.js";

fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.UPLOAD_DIR),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_")}`)
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [".jpg", ".jpeg", ".png", ".gif", ".pdf", ".txt", ".log", ".csv", ".zip", ".tar", ".gz", ".eml", ".msg"];
    cb(null, allowed.includes(path.extname(file.originalname).toLowerCase()));
  }
});

export const evidenceRouter = Router();
evidenceRouter.use(requireAuth);

evidenceRouter.post(
  "/upload",
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new ApiError(422, "INVALID_FILE_TYPE", "Evidence file is required or unsupported");
    let incident;
    try {
      incident = await prisma.incident.findUnique({ where: { id: req.body.incidentId } });
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      incident = demoIncidents.find((item) => item.id === req.body.incidentId);
    }
    if (!incident) throw new ApiError(404, "NOT_FOUND", "Incident not found");
    const fileBuffer = fs.readFileSync(req.file.path);
    try {
      const evidence = await prisma.evidence.create({
      data: {
        incidentId: incident.id,
        fileName: req.file.filename,
        originalName: req.file.originalname,
        filePath: req.file.path,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
        fileHash: sha256(fileBuffer),
        description: req.body.description,
        tags: req.body.tags ? String(req.body.tags).split(",").map((tag) => tag.trim()) : [],
        chainOfCustody: [{ userId: req.user!.id, action: "UPLOADED", timestamp: new Date().toISOString(), hashAlgorithm: "SHA256" }],
        uploadedById: req.user!.id
      }
    });
      await audit(req, "UPLOAD_EVIDENCE", "Evidence", evidence.id, evidence);
      return created(res, evidence, "Evidence uploaded");
    } catch (error) {
      if (!isDatabaseUnavailable(error)) throw error;
      return created(res, addDemoEvidence(req.body.incidentId, req.file, req.user!.id, req.body.description), "Evidence uploaded in demo mode");
    }
  })
);

evidenceRouter.get(
  "/incident/:incidentId",
  asyncHandler(async (req, res) => {
    const evidence = await prisma.evidence.findMany({ where: { incidentId: String(req.params.incidentId) }, orderBy: { uploadedAt: "desc" } });
    return ok(res, evidence);
  })
);

evidenceRouter.get(
  "/:id/verify",
  asyncHandler(async (req, res) => {
    const evidence = await prisma.evidence.findUnique({ where: { id: String(req.params.id) } });
    if (!evidence) throw new ApiError(404, "NOT_FOUND", "Evidence not found");
    const verified = fs.existsSync(evidence.filePath) && sha256(fs.readFileSync(evidence.filePath)) === evidence.fileHash;
    return ok(res, { ...evidence, integrityVerified: verified, verificationTimestamp: new Date().toISOString() });
  })
);
