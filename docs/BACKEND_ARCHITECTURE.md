# SentinelX - Backend Architecture

## 1. Technology Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **ORM**: Prisma
- **Database**: PostgreSQL
- **Caching**: Redis
- **Authentication**: JWT (Access + Refresh tokens)
- **Validation**: Joi / Zod
- **Hashing**: bcrypt
- **Email**: Nodemailer / SendGrid
- **File Upload**: Multer + AWS S3
- **Logging**: Winston
- **Testing**: Jest + Supertest
- **API Documentation**: Swagger/OpenAPI

---

## 2. Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts       # Prisma setup
│   │   ├── jwt.ts            # JWT configuration
│   │   ├── redis.ts          # Redis client
│   │   ├── mail.ts           # Email service
│   │   ├── env.ts            # Environment validation
│   │   └── constants.ts      # App constants
│   ├── middleware/
│   │   ├── auth.ts           # JWT verification
│   │   ├── rbac.ts           # Role-based access
│   │   ├── validation.ts     # Request validation
│   │   ├── errorHandler.ts   # Error handling
│   │   ├── logger.ts         # Request logging
│   │   ├── rateLimiter.ts    # Rate limiting
│   │   └── security.ts       # Security headers
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── users.controller.ts
│   │   ├── incidents.controller.ts
│   │   ├── evidence.controller.ts
│   │   ├── analytics.controller.ts
│   │   ├── ai.controller.ts
│   │   ├── audit.controller.ts
│   │   └── health.controller.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── incident.service.ts
│   │   ├── evidence.service.ts
│   │   ├── notification.service.ts
│   │   ├── ai.service.ts
│   │   ├── audit.service.ts
│   │   ├── email.service.ts
│   │   └── cache.service.ts
│   ├── repositories/
│   │   ├── user.repository.ts
│   │   ├── incident.repository.ts
│   │   ├── evidence.repository.ts
│   │   ├── audit.repository.ts
│   │   └── base.repository.ts
│   ├── validators/
│   │   ├── auth.schema.ts
│   │   ├── incident.schema.ts
│   │   ├── user.schema.ts
│   │   └── index.ts
│   ├── types/
│   │   ├── index.ts
│   │   ├── auth.types.ts
│   │   ├── incident.types.ts
│   │   ├── user.types.ts
│   │   ├── api.types.ts
│   │   └── express.types.ts
│   ├── utils/
│   │   ├── sanitizers.ts
│   │   ├── hash.ts
│   │   ├── jwt.ts
│   │   ├── errors.ts
│   │   ├── response.ts
│   │   ├── logger.ts
│   │   ├── validators.ts
│   │   └── formatters.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── auth.routes.ts
│   │   ├── users.routes.ts
│   │   ├── incidents.routes.ts
│   │   ├── evidence.routes.ts
│   │   ├── analytics.routes.ts
│   │   ├── ai.routes.ts
│   │   ├── audit.routes.ts
│   │   └── health.routes.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── jobs/
│   │   ├── incident-cleaner.ts
│   │   ├── notification-sender.ts
│   │   └── index.ts
│   ├── app.ts               # Express app setup
│   └── server.ts            # Entry point
├── tests/
│   ├── unit/
│   ├── integration/
│   └── setup.ts
├── .env.example
├── .env.production
├── package.json
├── tsconfig.json
├── jest.config.js
├── Dockerfile
└── docker-compose.yml
```

---

## 3. Middleware Stack

### 3.1 Middleware Order (Express)

```typescript
// src/app.ts
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import mongoSanitize from 'express-mongo-sanitize';
import { loggerMiddleware } from './middleware/logger';
import { securityMiddleware } from './middleware/security';
import { rateLimitMiddleware } from './middleware/rateLimiter';
import { authMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/errorHandler';
import routes from './routes';

const app = express();

// 1. Security Headers
app.use(helmet());

// 2. CORS Configuration
app.use(cors({
  origin: process.env.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// 3. Body Parser
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ limit: '10kb', extended: true }));

// 4. Request Logging
app.use(loggerMiddleware);

// 5. Data Sanitization
app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(sanitizeInputMiddleware); // XSS protection

// 6. Rate Limiting
app.use('/api', rateLimitMiddleware);

// 7. Health Check (No auth required)
app.use('/health', healthRoutes);

// 8. Routes
app.use('/api/v1', routes);

// 9. Error Handler (Must be last)
app.use(errorHandler);

export default app;
```

### 3.2 Authentication Middleware

```typescript
// src/middleware/auth.ts
import { Request, Response, NextFunction } from 'express';
import { verifyJWT } from '@/utils/jwt';
import { UnauthorizedError } from '@/utils/errors';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
        permissions: string[];
      };
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      throw new UnauthorizedError('No token provided');
    }

    const decoded = verifyJWT(token);
    
    req.user = decoded;
    next();
  } catch (error) {
    next(new UnauthorizedError('Invalid token'));
  }
};
```

### 3.3 RBAC Middleware

```typescript
// src/middleware/rbac.ts
import { Request, Response, NextFunction } from 'express';
import { ForbiddenError } from '@/utils/errors';

export const authorize = (requiredPermissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError('Not authenticated'));
    }

    const hasPermission = requiredPermissions.every(
      (perm) => req.user?.permissions.includes(perm)
    );

    if (!hasPermission) {
      return next(new ForbiddenError('Insufficient permissions'));
    }

    next();
  };
};

export const authorizeRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ForbiddenError('Access denied'));
    }
    next();
  };
};
```

### 3.4 Validation Middleware

```typescript
// src/middleware/validation.ts
import { Request, Response, NextFunction } from 'express';
import { Schema } from 'joi';
import { ValidationError } from '@/utils/errors';

export const validateRequest = (schema: Schema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(
      {
        body: req.body,
        params: req.params,
        query: req.query,
      },
      { abortEarly: false }
    );

    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));
      
      return next(new ValidationError('Validation failed', details));
    }

    req.body = value.body || req.body;
    req.params = value.params || req.params;
    req.query = value.query || req.query;
    
    next();
  };
};
```

### 3.5 Error Handler Middleware

```typescript
// src/middleware/errorHandler.ts
import { Request, Response, NextFunction } from 'express';
import { AppError } from '@/utils/errors';
import { logger } from '@/utils/logger';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  logger.error({
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    user: req.user?.id,
  });

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
      timestamp: new Date().toISOString(),
    });
  }

  // Unhandled errors
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
    timestamp: new Date().toISOString(),
  });
};
```

---

## 4. Request/Response Pattern

### 4.1 Route Handler Pattern

```typescript
// src/routes/incidents.routes.ts
import { Router } from 'express';
import { authMiddleware } from '@/middleware/auth';
import { authorize } from '@/middleware/rbac';
import { validateRequest } from '@/middleware/validation';
import { incidentController } from '@/controllers/incidents.controller';
import { createIncidentSchema } from '@/validators/incident.schema';

const router = Router();

// Create incident
router.post(
  '/',
  authMiddleware,
  validateRequest(createIncidentSchema),
  incidentController.create
);

// Get all incidents
router.get(
  '/',
  authMiddleware,
  incidentController.getAll
);

// Get incident by ID
router.get(
  '/:id',
  authMiddleware,
  incidentController.getById
);

// Update incident
router.put(
  '/:id',
  authMiddleware,
  authorize(['update_incidents']),
  validateRequest(updateIncidentSchema),
  incidentController.update
);

export default router;
```

### 4.2 Controller Pattern

```typescript
// src/controllers/incidents.controller.ts
import { Request, Response, NextFunction } from 'express';
import { incidentService } from '@/services/incident.service';
import { sendResponse, sendPaginatedResponse } from '@/utils/response';

export const incidentController = {
  create: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const incident = await incidentService.create(
        req.user!.id,
        req.body
      );

      // Log audit event
      await auditService.log({
        user_id: req.user!.id,
        action: 'CREATE_INCIDENT',
        entity_type: 'Incident',
        entity_id: incident.id,
        new_values: incident,
      });

      sendResponse(res, 201, incident, 'Incident created successfully');
    } catch (error) {
      next(error);
    }
  },

  getAll: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { page = 1, limit = 20, status, severity } = req.query;

      const result = await incidentService.getAll({
        page: Number(page),
        limit: Number(limit),
        status: status as string,
        severity: severity as string,
        userId: req.user!.id,
        userRole: req.user!.role,
      });

      sendPaginatedResponse(res, 200, result.data, result.pagination);
    } catch (error) {
      next(error);
    }
  },

  getById: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const incident = await incidentService.getById(
        req.params.id,
        req.user!.id,
        req.user!.role
      );

      sendResponse(res, 200, incident);
    } catch (error) {
      next(error);
    }
  },

  update: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const incident = await incidentService.update(
        req.params.id,
        req.body,
        req.user!.id
      );

      sendResponse(res, 200, incident, 'Incident updated successfully');
    } catch (error) {
      next(error);
    }
  },
};
```

### 4.3 Service Pattern

```typescript
// src/services/incident.service.ts
import { prisma } from '@/config/database';
import { incidentRepository } from '@/repositories/incident.repository';
import { aiService } from './ai.service';
import { notificationService } from './notification.service';
import { NotFoundError, ForbiddenError } from '@/utils/errors';
import { IncidentCategory, IncidentSeverity } from '@prisma/client';

export const incidentService = {
  async create(userId: string, data: CreateIncidentDto) {
    // Validate user exists
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    // Generate unique incident ID
    const latestIncident = await incidentRepository.getLatest();
    const incidentNumber = (latestIncident?.id ? parseInt(latestIncident.id.split('-')[2]) + 1 : 1);
    const incidentId = `INC-${new Date().getFullYear()}-${String(incidentNumber).padStart(5, '0')}`;

    // Create incident
    const incident = await prisma.incident.create({
      data: {
        incident_id_display: incidentId,
        title: data.title,
        description: data.description,
        category: data.category,
        severity: data.severity || IncidentSeverity.MEDIUM,
        status: 'REPORTED',
        created_by_id: userId,
        risk_score: 0,
      },
      include: {
        created_by: true,
        ai_report: true,
      },
    });

    // Trigger AI analysis
    const aiReport = await aiService.analyzeIncident(incident);
    
    // Update severity based on AI report
    const updatedIncident = await prisma.incident.update({
      where: { id: incident.id },
      data: {
        severity: aiReport.predicted_severity,
        risk_score: aiReport.confidence,
        ai_report_id: aiReport.id,
      },
      include: {
        created_by: true,
        ai_report: true,
      },
    });

    // Send notifications
    await notificationService.notifyNewIncident(updatedIncident);

    return updatedIncident;
  },

  async getAll(filters: GetIncidentsFilter) {
    const incidents = await incidentRepository.findMany({
      where: this.buildWhereClause(filters),
      page: filters.page,
      limit: filters.limit,
    });

    return incidents;
  },

  async getById(id: string, userId: string, userRole: string) {
    const incident = await incidentRepository.findById(id);
    
    if (!incident) {
      throw new NotFoundError('Incident not found');
    }

    // Check access
    if (!this.canAccessIncident(incident, userId, userRole)) {
      throw new ForbiddenError('Access denied');
    }

    return incident;
  },

  async update(id: string, data: UpdateIncidentDto, userId: string) {
    const incident = await this.getById(id, userId, 'ADMIN');

    return prisma.incident.update({
      where: { id },
      data,
      include: {
        created_by: true,
        assigned_analyst: true,
        ai_report: true,
      },
    });
  },

  private buildWhereClause(filters: GetIncidentsFilter) {
    const where: any = {};

    if (filters.status) where.status = filters.status;
    if (filters.severity) where.severity = filters.severity;

    // Role-based filtering
    if (filters.userRole === 'REPORTER') {
      where.created_by_id = filters.userId;
    } else if (filters.userRole === 'ANALYST') {
      where.OR = [
        { assigned_analyst_id: filters.userId },
        { created_by_id: filters.userId },
      ];
    }

    return where;
  },

  private canAccessIncident(
    incident: any,
    userId: string,
    userRole: string
  ): boolean {
    if (userRole === 'ADMIN') return true;
    if (incident.created_by_id === userId) return true;
    if (incident.assigned_analyst_id === userId) return true;
    return false;
  },
};
```

### 4.4 Repository Pattern

```typescript
// src/repositories/incident.repository.ts
import { prisma } from '@/config/database';

interface FindManyOptions {
  where: any;
  page: number;
  limit: number;
}

export const incidentRepository = {
  async findMany({ where, page = 1, limit = 20 }: FindManyOptions) {
    const skip = (page - 1) * limit;

    const [incidents, total] = await Promise.all([
      prisma.incident.findMany({
        where,
        skip,
        take: limit,
        include: {
          created_by: { select: { id: true, full_name: true, email: true } },
          assigned_analyst: { select: { id: true, full_name: true } },
          ai_report: true,
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.incident.count({ where }),
    ]);

    return {
      data: incidents,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        has_next: page < Math.ceil(total / limit),
        has_prev: page > 1,
      },
    };
  },

  async findById(id: string) {
    return prisma.incident.findUnique({
      where: { id },
      include: {
        created_by: true,
        assigned_analyst: true,
        evidence: true,
        ai_report: true,
      },
    });
  },

  async create(data: any) {
    return prisma.incident.create({
      data,
      include: {
        created_by: true,
        ai_report: true,
      },
    });
  },

  async update(id: string, data: any) {
    return prisma.incident.update({
      where: { id },
      data,
      include: {
        created_by: true,
        assigned_analyst: true,
      },
    });
  },

  async delete(id: string) {
    return prisma.incident.delete({ where: { id } });
  },

  async getLatest() {
    return prisma.incident.findFirst({
      orderBy: { created_at: 'desc' },
    });
  },
};
```

---

## 5. Validation Schemas

```typescript
// src/validators/incident.schema.ts
import Joi from 'joi';
import { IncidentCategory, IncidentSeverity } from '@prisma/client';

export const createIncidentSchema = Joi.object().keys({
  body: Joi.object().keys({
    title: Joi.string()
      .trim()
      .max(255)
      .required()
      .messages({ 'string.empty': 'Title is required' }),
    
    description: Joi.string()
      .trim()
      .max(5000)
      .required(),
    
    category: Joi.string()
      .valid(...Object.values(IncidentCategory))
      .required(),
    
    severity: Joi.string()
      .valid(...Object.values(IncidentSeverity))
      .optional(),
  }),
});

export const updateIncidentSchema = Joi.object().keys({
  params: Joi.object().keys({
    id: Joi.string().uuid().required(),
  }),
  
  body: Joi.object().keys({
    title: Joi.string().trim().max(255).optional(),
    description: Joi.string().trim().max(5000).optional(),
    status: Joi.string().optional(),
    severity: Joi.string().optional(),
  }),
});
```

---

## 6. Error Handling

### 6.1 Custom Error Classes

```typescript
// src/utils/errors.ts
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: any
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(422, 'VALIDATION_ERROR', message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super(401, 'UNAUTHORIZED', message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super(403, 'FORBIDDEN', message);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string = 'Not found') {
    super(404, 'NOT_FOUND', message);
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, 'CONFLICT', message);
  }
}
```

---

## 7. Security Features

### 7.1 Password Hashing

```typescript
// src/utils/hash.ts
import bcrypt from 'bcrypt';

export const hashPassword = async (password: string): Promise<string> => {
  return bcrypt.hash(password, 10);
};

export const comparePassword = async (
  password: string,
  hash: string
): Promise<boolean> => {
  return bcrypt.compare(password, hash);
};
```

### 7.2 JWT Utilities

```typescript
// src/utils/jwt.ts
import jwt from 'jsonwebtoken';

export const generateAccessToken = (payload: any): string => {
  return jwt.sign(payload, process.env.JWT_SECRET!, {
    expiresIn: '15m',
  });
};

export const generateRefreshToken = (payload: any): string => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET!, {
    expiresIn: '7d',
  });
};

export const verifyJWT = (token: string): any => {
  return jwt.verify(token, process.env.JWT_SECRET!);
};

export const verifyRefreshToken = (token: string): any => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET!);
};
```

### 7.3 Input Sanitization

```typescript
// src/utils/sanitizers.ts
import DOMPurify from 'isomorphic-dompurify';

export const sanitizeInput = (input: string): string => {
  return DOMPurify.sanitize(input);
};

export const sanitizeObject = (obj: any): any => {
  if (typeof obj !== 'object' || obj === null) {
    return typeof obj === 'string' ? sanitizeInput(obj) : obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }

  const sanitized: any = {};
  for (const [key, value] of Object.entries(obj)) {
    sanitized[key] = sanitizeObject(value);
  }

  return sanitized;
};

export const sanitizeMiddleware = (req: Request, res: Response, next: NextFunction) => {
  req.body = sanitizeObject(req.body);
  req.query = sanitizeObject(req.query);
  next();
};
```

---

## 8. Logging

```typescript
// src/utils/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

export const loggerMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    logger.info({
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration,
      user: req.user?.id,
    });
  });

  next();
};
```

---

## 9. AI Service

```typescript
// src/services/ai.service.ts
export const aiService = {
  async analyzeIncident(incident: Incident) {
    // Extract keywords and context
    const text = `${incident.title} ${incident.description}`.toLowerCase();

    // Rule-based analysis
    const indicators = this.extractKeyIndicators(text);
    const classification = this.classifyIncident(indicators);
    const severity = this.predictSeverity(indicators, classification);

    // Generate recommendations
    const recommendations = this.generateRecommendations(classification);

    // Save AI report
    return prisma.aIReport.create({
      data: {
        incident_id: incident.id,
        predicted_severity: severity,
        confidence: this.calculateConfidence(indicators),
        classification,
        reasoning: this.generateReasoning(indicators),
        key_indicators: JSON.stringify(indicators),
        threats_detected: JSON.stringify(this.identifyThreats(classification)),
        recommended_actions: JSON.stringify(recommendations),
        isolation_required: severity === 'CRITICAL',
        credential_reset: this.shouldResetCredentials(classification),
      },
    });
  },

  private extractKeyIndicators(text: string): string[] {
    const indicators: string[] = [];

    if (text.includes('encrypted') || text.includes('ransom')) {
      indicators.push('ransomware_indicators');
    }
    if (text.includes('fake') || text.includes('phishing')) {
      indicators.push('phishing_indicators');
    }
    if (text.includes('malware') || text.includes('virus')) {
      indicators.push('malware_indicators');
    }

    return indicators;
  },

  private classifyIncident(indicators: string[]): string {
    if (indicators.includes('ransomware_indicators')) return 'RANSOMWARE';
    if (indicators.includes('phishing_indicators')) return 'PHISHING';
    if (indicators.includes('malware_indicators')) return 'MALWARE';
    return 'OTHER';
  },

  private predictSeverity(indicators: string[], classification: string): string {
    if (classification === 'RANSOMWARE') return 'CRITICAL';
    if (classification === 'MALWARE' && indicators.length > 2) return 'HIGH';
    if (classification === 'PHISHING') return 'MEDIUM';
    return 'LOW';
  },

  private calculateConfidence(indicators: string[]): number {
    return Math.min(100, 50 + indicators.length * 15);
  },

  private generateRecommendations(classification: string): string[] {
    const recommendations: Record<string, string[]> = {
      RANSOMWARE: [
        'Isolate affected systems immediately',
        'Do not pay ransom',
        'Preserve evidence for forensic analysis',
        'Contact law enforcement',
      ],
      PHISHING: [
        'Alert all users',
        'Block sender domain',
        'Check for compromised credentials',
        'Enable email filtering rules',
      ],
      MALWARE: [
        'Quarantine infected systems',
        'Scan all systems',
        'Update antivirus definitions',
        'Reset compromised credentials',
      ],
    };

    return recommendations[classification] || ['Investigate further'];
  },

  private shouldResetCredentials(classification: string): boolean {
    return ['PHISHING', 'MALWARE', 'CREDENTIAL_THEFT'].includes(classification);
  },

  private identifyThreats(classification: string): string[] {
    const threats: Record<string, string[]> = {
      RANSOMWARE: ['data_loss', 'business_disruption', 'financial_loss'],
      PHISHING: ['credential_theft', 'account_compromise'],
      MALWARE: ['data_exfiltration', 'system_compromise'],
    };

    return threats[classification] || [];
  },

  private generateReasoning(indicators: string[]): string {
    return `Analysis based on detected indicators: ${indicators.join(', ')}`;
  },
};
```

---

## 10. Testing Strategy

### 10.1 Unit Test Example

```typescript
// tests/unit/services/incident.service.test.ts
import { incidentService } from '@/services/incident.service';
import * as incidentRepository from '@/repositories/incident.repository';

describe('Incident Service', () => {
  describe('create', () => {
    it('should create an incident with auto-generated ID', async () => {
      const userId = 'usr_123';
      const incidentData = {
        title: 'Test Incident',
        description: 'Test description',
        category: 'PHISHING',
      };

      const result = await incidentService.create(userId, incidentData);

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('incident_id_display');
      expect(result.title).toBe(incidentData.title);
    });
  });
});
```

### 10.2 Integration Test Example

```typescript
// tests/integration/incidents.test.ts
import request from 'supertest';
import app from '@/app';

describe('Incidents API', () => {
  let authToken: string;
  let incidentId: string;

  beforeAll(async () => {
    // Login
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'analyst@test.com',
        password: 'TestPass123!@#',
      });

    authToken = loginRes.body.data.access_token;
  });

  describe('POST /incidents', () => {
    it('should create a new incident', async () => {
      const res = await request(app)
        .post('/api/v1/incidents')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Phishing Campaign',
          description: 'Suspicious emails detected',
          category: 'PHISHING',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('id');
      
      incidentId = res.body.data.id;
    });
  });

  describe('GET /incidents/:id', () => {
    it('should get incident details', async () => {
      const res = await request(app)
        .get(`/api/v1/incidents/${incidentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(incidentId);
    });
  });
});
```

---

## 11. Deployment Configuration

### 11.1 Environment Variables

```bash
# .env.example
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/sentinelx

# JWT
JWT_SECRET=your_jwt_secret_here
JWT_REFRESH_SECRET=your_refresh_secret_here

# Redis
REDIS_URL=redis://localhost:6379

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# S3
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_S3_BUCKET=sentinelx-evidence
AWS_REGION=us-east-1

# Frontend
FRONTEND_URL=http://localhost:3000

# API
API_URL=http://localhost:3001
```

---

## 12. Production Best Practices

✅ **Security**:
- All endpoints require authentication (except /health, /auth/*)
- Rate limiting on all endpoints
- Input validation and sanitization
- CORS configured strictly
- Helmet security headers
- JWT token rotation
- Bcrypt password hashing

✅ **Performance**:
- Database query optimization
- Redis caching for sessions and frequently accessed data
- Pagination on list endpoints
- Connection pooling
- Monitoring and metrics

✅ **Reliability**:
- Structured error handling
- Comprehensive logging
- Health check endpoint
- Database transactions
- Graceful shutdown

✅ **Maintainability**:
- Clean code structure (MVC)
- TypeScript for type safety
- Comprehensive tests
- API documentation
- Audit logging

---

*Last Updated: May 11, 2024*
