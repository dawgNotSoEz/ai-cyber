import { IncidentCategory, IncidentSeverity, IncidentStatus, RoleName, type Prisma } from "@prisma/client";
import { analyzeText } from "./ai.service.js";
import { sha256 } from "../utils/crypto.js";

export const demoAdmin = {
  id: "demo-admin",
  email: "admin@sentinelx.com",
  fullName: "SentinelX Admin",
  organization: "SentinelX SOC",
  role: RoleName.ADMIN,
  isActive: true,
  emailVerified: true
};

export const demoAnalyst = {
  id: "demo-analyst",
  email: "analyst@sentinelx.com",
  fullName: "Maya Iyer",
  organization: "SentinelX SOC",
  role: RoleName.ANALYST,
  isActive: true,
  emailVerified: true
};

const now = new Date().toISOString();

export const demoIncidents = [
  createDemoIncident("demo-inc-1", "INC-2026-00001", "Ransom note on finance endpoint", "Users report encrypted files and a bitcoin ransom note on FIN-042."),
  createDemoIncident("demo-inc-2", "INC-2026-00002", "Fake login portal reported", "Employee received fake login link spoofing Microsoft 365 asking for credentials."),
  createDemoIncident("demo-inc-3", "INC-2026-00003", "SQL injection attempts", "WAF detected union select and or 1=1 payloads against the customer portal.")
];

function createDemoIncident(id: string, incidentId: string, title: string, description: string) {
  const ai = analyzeText(title, description);
  return {
    id,
    incidentId,
    title,
    description,
    category: ai.classification,
    severity: ai.predictedSeverity,
    riskScore: ai.riskScore,
    status: IncidentStatus.REPORTED as IncidentStatus,
    createdById: demoAdmin.id,
    assignedAnalystId: demoAnalyst.id,
    createdAt: now,
    updatedAt: now,
    createdBy: { id: demoAdmin.id, fullName: demoAdmin.fullName, email: demoAdmin.email },
    assignedAnalyst: { id: demoAnalyst.id, fullName: demoAnalyst.fullName, email: demoAnalyst.email },
    aiReports: [{ id: `${id}-ai`, incidentId: id, ...ai, createdAt: now }],
    evidence: [],
    auditLogs: [],
    investigationNotes: ""
  };
}

export function isDatabaseUnavailable(error: unknown) {
  return String(error).includes("Can't reach database server") || String(error).includes("PrismaClientInitializationError") || String(error).includes("P1001");
}

export function demoLogin(email: string, password: string) {
  if (email === demoAdmin.email && password === "AdminPass123!@#") return demoAdmin;
  if (email === demoAnalyst.email && password === "AnalystPass123!@#") return demoAnalyst;
  return null;
}

export function listDemoIncidents(query: Record<string, unknown>) {
  const search = String(query.search ?? query.q ?? "").toLowerCase();
  return demoIncidents.filter((incident) => {
    const matchesSearch = !search || `${incident.incidentId} ${incident.title} ${incident.description}`.toLowerCase().includes(search);
    const matchesSeverity = !query.severity || incident.severity === query.severity;
    const matchesStatus = !query.status || incident.status === query.status;
    const matchesCategory = !query.category || incident.category === query.category;
    return matchesSearch && matchesSeverity && matchesStatus && matchesCategory;
  });
}

export function addDemoIncident(input: { title: string; description: string; category?: IncidentCategory; severity?: IncidentSeverity }) {
  const incident = createDemoIncident(`demo-inc-${demoIncidents.length + 1}`, `INC-2026-${String(demoIncidents.length + 1).padStart(5, "0")}`, input.title, input.description);
  incident.category = input.category ?? incident.category;
  incident.severity = input.severity ?? incident.severity;
  demoIncidents.unshift(incident);
  return incident;
}

export function addDemoEvidence(incidentId: string, file: Express.Multer.File, uploadedById: string, description?: string) {
  const incident = demoIncidents.find((item) => item.id === incidentId);
  const evidence = {
    id: `demo-evidence-${Date.now()}`,
    incidentId,
    fileName: file.filename,
    originalName: file.originalname,
    filePath: file.path,
    fileSize: file.size,
    mimeType: file.mimetype,
    fileHash: sha256(`${file.originalname}-${file.size}-${Date.now()}`),
    hashAlgorithm: "SHA256",
    description,
    tags: [],
    chainOfCustody: [{ userId: uploadedById, action: "UPLOADED", timestamp: new Date().toISOString(), hashAlgorithm: "SHA256" }],
    uploadedById,
    uploadedAt: new Date().toISOString()
  };
  incident?.evidence.unshift(evidence as never);
  return evidence;
}

export function demoStats() {
  const open = demoIncidents.filter((incident) => incident.status !== IncidentStatus.RESOLVED && incident.status !== IncidentStatus.CLOSED).length;
  return {
    incidents: {
      total: demoIncidents.length,
      open,
      critical: demoIncidents.filter((incident) => incident.severity === IncidentSeverity.CRITICAL).length,
      resolved: demoIncidents.length - open
    },
    severityDistribution: countBy(demoIncidents, "severity"),
    categoryDistribution: countBy(demoIncidents, "category"),
    analystPerformance: [{ id: demoAnalyst.id, name: demoAnalyst.fullName, assigned: demoIncidents.length, resolved: 0, averageTimeHours: 0 }],
    monthlyTrend: [{ month: "2026-05", created: demoIncidents.length, resolved: 0 }]
  };
}

function countBy(items: typeof demoIncidents, key: "severity" | "category") {
  return items.reduce<Record<string, number>>((acc, item) => {
    acc[item[key]] = (acc[item[key]] ?? 0) + 1;
    return acc;
  }, {});
}

export type DemoIncident = (typeof demoIncidents)[number];
export type JsonObject = Prisma.JsonObject;
