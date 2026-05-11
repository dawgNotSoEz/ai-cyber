import { IncidentCategory, IncidentSeverity, IncidentStatus, RoleName } from "@prisma/client";
import { z } from "zod";

const strongPassword = z.string().min(12).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/).regex(/[^A-Za-z0-9]/);

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(255),
    email: z.string().trim().email().toLowerCase(),
    password: strongPassword,
    organization: z.string().trim().min(2).max(255)
  })
});

export const loginSchema = z.object({
  body: z.object({ email: z.string().email().toLowerCase(), password: z.string().min(1) })
});

export const resetPasswordSchema = z.object({
  body: z.object({
    email: z.string().email().toLowerCase(),
    otp: z.string().length(6),
    password: strongPassword
  })
});

export const incidentCreateSchema = z.object({
  body: z.object({
    title: z.string().trim().min(5).max(180),
    description: z.string().trim().min(10).max(5000),
    category: z.nativeEnum(IncidentCategory).optional(),
    severity: z.nativeEnum(IncidentSeverity).optional()
  })
});

export const incidentUpdateSchema = z.object({
  params: z.object({ id: z.string().min(1) }),
  body: z.object({
    title: z.string().trim().min(5).max(180).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    severity: z.nativeEnum(IncidentSeverity).optional(),
    status: z.nativeEnum(IncidentStatus).optional(),
    investigationNotes: z.string().max(5000).optional(),
    containmentActions: z.array(z.string()).optional(),
    remediationActions: z.array(z.string()).optional(),
    resolutionNotes: z.string().optional()
  })
});

export const assignSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({ assignedAnalystId: z.string(), dueDate: z.string().datetime().optional() })
});

export const statusSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    status: z.nativeEnum(IncidentStatus),
    notes: z.string().max(2000).optional()
  })
});

export const userUpdateSchema = z.object({
  params: z.object({ id: z.string() }),
  body: z.object({
    fullName: z.string().min(2).optional(),
    organization: z.string().min(2).optional(),
    role: z.nativeEnum(RoleName).optional(),
    isActive: z.boolean().optional()
  })
});
