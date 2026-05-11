import { RoleName } from "@prisma/client";
import { prisma } from "../src/config/prisma.js";
import { hashSecret } from "../src/utils/crypto.js";
import { analyzeText } from "../src/services/ai.service.js";

async function main() {
  const adminRole = await prisma.role.upsert({
    where: { name: RoleName.ADMIN },
    update: {},
    create: {
      name: RoleName.ADMIN,
      description: "Full SOC administration, user management, assignment, analytics, and audit access.",
      permissions: ["manage_users", "assign_incidents", "view_analytics", "view_audit_logs", "update_settings"]
    }
  });
  const analystRole = await prisma.role.upsert({
    where: { name: RoleName.ANALYST },
    update: {},
    create: {
      name: RoleName.ANALYST,
      description: "Investigate incidents, upload evidence, update workflow, and generate reports.",
      permissions: ["investigate_incidents", "upload_evidence", "update_status", "generate_reports"]
    }
  });
  await prisma.role.upsert({
    where: { name: RoleName.REPORTER },
    update: {},
    create: {
      name: RoleName.REPORTER,
      description: "Report incidents, upload supporting files, and track own submissions.",
      permissions: ["report_incidents", "upload_evidence", "track_own_incidents"]
    }
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@sentinelx.com" },
    update: {},
    create: {
      email: "admin@sentinelx.com",
      fullName: "SentinelX Admin",
      organization: "SentinelX SOC",
      role: RoleName.ADMIN,
      roleId: adminRole.id,
      emailVerified: true,
      passwordHash: await hashSecret("AdminPass123!@#")
    }
  });

  const analyst = await prisma.user.upsert({
    where: { email: "analyst@sentinelx.com" },
    update: {},
    create: {
      email: "analyst@sentinelx.com",
      fullName: "Maya Iyer",
      organization: "SentinelX SOC",
      role: RoleName.ANALYST,
      roleId: analystRole.id,
      emailVerified: true,
      passwordHash: await hashSecret("AnalystPass123!@#")
    }
  });

  const existing = await prisma.incident.count();
  if (existing === 0) {
    const samples = [
      ["Ransom note on finance endpoint", "Users report encrypted files and a bitcoin ransom note on FIN-042."],
      ["Fake login portal reported", "Employee received fake login link spoofing Microsoft 365 asking for credentials."],
      ["SQL injection attempts", "WAF detected union select and or 1=1 payloads against the customer portal."]
    ];
    for (let i = 0; i < samples.length; i += 1) {
      const [title, description] = samples[i];
      const ai = analyzeText(title, description);
      await prisma.incident.create({
        data: {
          incidentId: `INC-${new Date().getFullYear()}-${String(i + 1).padStart(5, "0")}`,
          title,
          description,
          category: ai.classification,
          severity: ai.predictedSeverity,
          riskScore: ai.riskScore,
          createdById: admin.id,
          assignedAnalystId: analyst.id,
          aiReports: { create: ai }
        }
      });
    }
  }
}

main().finally(() => prisma.$disconnect());
