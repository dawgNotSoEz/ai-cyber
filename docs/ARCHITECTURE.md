# SentinelX - System Architecture Documentation

## Executive Summary

**SentinelX** is a production-grade, AI-powered cyber incident management system designed for enterprise-level security operations. It provides real-time incident detection, AI-assisted analysis, investigation workflows, and comprehensive audit trails.

---

## 1. SYSTEM OVERVIEW

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React + TypeScript SPA (Vite)                       │  │
│  │  - Dashboard, Incident Mgmt, Analytics, Reports      │  │
│  │  - Dark Mode UI with Neon Accents (Tailwind CSS)     │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↓ (HTTPS/Axios)
┌─────────────────────────────────────────────────────────────┐
│                  API GATEWAY LAYER                          │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Express.js REST API                                 │  │
│  │  - Authentication & Authorization                    │  │
│  │  - Rate Limiting & DDoS Protection                   │  │
│  │  - Request Validation & Sanitization                 │  │
│  │  - Helmet Security Headers                           │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              BUSINESS LOGIC LAYER                           │
│  ┌────────────────┬──────────────┬──────────────┐           │
│  │ Auth Service   │ Incident Mgmt │ AI Analytics │           │
│  ├────────────────┼──────────────┼──────────────┤           │
│  │ User Mgmt      │ Evidence Mgmt │ Severity     │           │
│  │ RBAC           │ Notifications │ Prediction   │           │
│  │ Audit Logs     │ Reports       │ Auto-Classify│           │
│  └────────────────┴──────────────┴──────────────┘           │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│                  DATA LAYER                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  PostgreSQL (Primary) + Redis Cache (Session/Cache)  │  │
│  │  - Incident Data                                     │  │
│  │  - User Management                                   │  │
│  │  - Audit Logs                                        │  │
│  │  - Evidence Storage Metadata                         │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              ↓
┌─────────────────────────────────────────────────────────────┐
│              EXTERNAL SERVICES                              │
│  - Email Service (SendGrid/SMTP)                            │
│  - File Storage (AWS S3 / Cloud Storage)                    │
│  - AI Analysis Engine (OpenAI / Custom ML)                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. TECHNOLOGY STACK

### Frontend
- **Framework**: React 18+ with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: React Context API + Zustand
- **Data Fetching**: Axios + React Query
- **Routing**: React Router v6
- **Charts**: Recharts / Chart.js
- **Form Handling**: React Hook Form + Zod
- **UI Components**: Custom built (Headless UI patterns)

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Language**: TypeScript
- **ORM**: Prisma (for PostgreSQL)
- **Authentication**: JWT (Access + Refresh tokens)
- **Validation**: Joi / Zod
- **Hashing**: bcrypt
- **Email**: Nodemailer / SendGrid
- **Caching**: Redis

### Database
- **Primary**: PostgreSQL 14+
- **Cache**: Redis 6+
- **ORM**: Prisma
- **Migrations**: Prisma Migrate

### DevOps & Deployment
- **Container**: Docker
- **Orchestration**: Docker Compose (dev), Railway (production)
- **Version Control**: Git
- **CI/CD**: GitHub Actions (ready)
- **Environment**: dotenv

### Testing
- **Unit Testing**: Jest
- **E2E Testing**: Playwright
- **API Testing**: Supertest
- **Coverage**: >80% target

---

## 3. ARCHITECTURE PATTERNS

### 3.1 Backend Patterns

#### Layered Architecture
```
Controllers
    ↓
Services
    ↓
Repositories (Data Access)
    ↓
Database
```

#### Middleware Stack (Express)
```
1. Request Logging
2. CORS
3. Helmet (Security)
4. Body Parser (JSON/URL-encoded)
5. Authentication (JWT verify)
6. Authorization (RBAC)
7. Rate Limiting
8. Request Validation
9. Error Handler
```

### 3.2 Frontend Patterns

#### Component Architecture
```
Pages (Routes)
    ├── Layout Components
    ├── Feature Components
    │   ├── Container Components (Logic)
    │   └── Presentational Components (UI)
    └── Shared Components
        ├── Forms
        ├── Modal
        └── Notifications
```

#### State Management Strategy
- **Global State**: User, Auth, Notifications (Zustand)
- **Server State**: Incidents, Evidence, Analytics (React Query)
- **Local State**: Form inputs, UI toggles (React.useState)

---

## 4. CORE MODULES

### 4.1 Authentication Module
- **Signup**: Email verification, password strength validation
- **Login**: Rate limiting, MFA support (v2)
- **JWT**: Access token (15 min) + Refresh token (7 days)
- **Password Reset**: Email-based OTP flow
- **Session Management**: Secure cookie + token

### 4.2 Incident Management Module
- **Creation**: Automated categorization, severity prediction
- **Assignment**: Load balancing, skill matching (v2)
- **Status Workflow**: Reported → Under Review → Investigating → Contained → Resolved → Closed
- **Search & Filter**: Elasticsearch integration (v2)
- **Bulk Operations**: Batch assign, close, escalate

### 4.3 AI Analysis Module
- **Severity Prediction**: Rule engine + ML model (phasing)
- **Incident Classification**: Keyword matching + pattern recognition
- **Auto-Recommendations**: Smart remediation suggestions
- **Threat Intelligence**: IP/domain reputation lookup (v2)

### 4.4 Evidence Management Module
- **Upload**: Multiple file types (images, PDFs, logs, ZIP)
- **Metadata**: SHA256 hash, timestamp, uploader, versioning
- **Chain of Custody**: Immutable audit trail
- **Retention Policy**: Automatic archival

### 4.5 Audit & Compliance Module
- **Event Logging**: Every action tracked
- **Audit Trail**: User, timestamp, action, changes
- **Compliance Reports**: GDPR, HIPAA, SOC2 (v2)
- **Data Retention**: Configurable policies

### 4.6 Notification System
- **Channels**: In-app, Email
- **Triggers**: New incident, critical severity, assignment, deadline
- **Templates**: Customizable notification messages
- **Digest**: Daily summary (v2)

---

## 5. SECURITY ARCHITECTURE

### 5.1 Authentication & Authorization
```
┌─────────────┐
│ Client      │
└──────┬──────┘
       │ POST /api/auth/login
       ↓
┌──────────────────┐
│ Auth Controller  │──→ Validate credentials
└──────┬───────────┘
       │ Generate JWT
       ↓
┌──────────────────────────────────────┐
│ Access Token (15 min)                │
│ + Refresh Token (7 days, HTTP-only)  │
└──────────────────────────────────────┘
       │
       ↓ Include in header
┌──────────────────────┐
│ Protected Route      │
│ JWT Middleware       │──→ Verify & Decode
│ RBAC Middleware      │──→ Check permissions
└──────────────────────┘
```

### 5.2 Security Layers

1. **Network Security**
   - HTTPS/TLS only
   - CORS whitelist
   - Rate limiting

2. **Application Security**
   - Input sanitization (DOMPurify, Joi)
   - SQL injection prevention (Prisma ORM)
   - XSS protection (CSP headers)
   - CSRF tokens (for state-changing operations)
   - Password hashing (bcrypt, 10 rounds)

3. **Data Security**
   - Encrypted sensitive fields
   - Environment variables for secrets
   - Role-based access control (RBAC)

4. **Audit Security**
   - Immutable audit logs
   - Timestamped events
   - User attribution

### 5.3 Password Policy
```
- Minimum 12 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character (!@#$%^&*)
- No common patterns (123456, password, etc.)
```

---

## 6. DATA FLOW ARCHITECTURE

### 6.1 Incident Creation Flow
```
User Report Incident
        ↓
Frontend Validation
        ↓
Axios POST → Backend
        ↓
Auth Middleware (Verify JWT)
        ↓
Validation Middleware (Joi Schema)
        ↓
Sanitization (XSS, SQL injection prevention)
        ↓
Create Incident (Service Layer)
        ├─ Auto-generate Incident ID
        ├─ Assign severity (AI engine)
        ├─ Classify category
        └─ Create audit log entry
        ↓
Store in PostgreSQL
        ↓
Trigger Notifications
        ├─ Email to admins
        ├─ In-app notification
        └─ Slack/webhook (optional)
        ↓
Response to Frontend with Incident Data
        ↓
Update UI (React Query)
```

### 6.2 AI Analysis Flow
```
New Incident Created
        ↓
Trigger AI Service
        ↓
Extract Keywords & Context
        ↓
Rule Engine Evaluation
        ├─ Check keywords
        ├─ Match patterns
        └─ Calculate risk score
        ↓
Generate Recommendations
        ├─ Isolate endpoints
        ├─ Reset credentials
        ├─ Block IPs
        └─ Preserve evidence
        ↓
Store AI Report
        ↓
Display in UI Dashboard
```

---

## 7. SCALABILITY CONSIDERATIONS

### 7.1 Horizontal Scaling
- **Stateless API**: No session state in memory
- **Load Balancer**: Distribute traffic (Railway handles this)
- **Database Replication**: Read replicas for analytics queries
- **Caching Layer**: Redis for frequently accessed data

### 7.2 Performance Optimization
- **Pagination**: Limit API responses to 20-50 items
- **Indexing**: Database indexes on frequently queried fields
- **Connection Pooling**: Prisma connection pooling
- **CDN**: Static assets delivered via CDN
- **Lazy Loading**: React lazy components

### 7.3 Database Optimization
```sql
-- Key Indexes
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_created_at ON incidents(created_at DESC);
CREATE INDEX idx_incidents_assigned_analyst ON incidents(assigned_analyst_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
```

---

## 8. FOLDER STRUCTURE

### 8.1 Backend Structure
```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   ├── jwt.ts
│   │   ├── mail.ts
│   │   └── env.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── rbac.ts
│   │   ├── validation.ts
│   │   ├── errorHandler.ts
│   │   └── logger.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── users.controller.ts
│   │   ├── incidents.controller.ts
│   │   ├── evidence.controller.ts
│   │   ├── analytics.controller.ts
│   │   ├── ai.controller.ts
│   │   └── audit.controller.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── user.service.ts
│   │   ├── incident.service.ts
│   │   ├── evidence.service.ts
│   │   ├── notification.service.ts
│   │   ├── ai.service.ts
│   │   └── audit.service.ts
│   ├── repositories/
│   │   ├── user.repository.ts
│   │   ├── incident.repository.ts
│   │   ├── evidence.repository.ts
│   │   └── audit.repository.ts
│   ├── types/
│   │   ├── index.ts
│   │   ├── auth.types.ts
│   │   ├── incident.types.ts
│   │   └── user.types.ts
│   ├── utils/
│   │   ├── validators.ts
│   │   ├── sanitizers.ts
│   │   ├── jwt.ts
│   │   ├── hash.ts
│   │   └── logger.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── auth.routes.ts
│   │   ├── users.routes.ts
│   │   ├── incidents.routes.ts
│   │   ├── evidence.routes.ts
│   │   ├── analytics.routes.ts
│   │   ├── ai.routes.ts
│   │   └── audit.routes.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── app.ts
├── .env.example
├── package.json
├── tsconfig.json
├── jest.config.js
└── README.md
```

### 8.2 Frontend Structure
```
frontend/
├── src/
│   ├── pages/
│   │   ├── Landing.tsx
│   │   ├── Login.tsx
│   │   ├── Register.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Incidents/
│   │   │   ├── IncidentList.tsx
│   │   │   ├── IncidentDetail.tsx
│   │   │   └── CreateIncident.tsx
│   │   ├── Analytics.tsx
│   │   ├── Reports.tsx
│   │   ├── Users/
│   │   │   ├── UserList.tsx
│   │   │   └── UserSettings.tsx
│   │   ├── AuditLogs.tsx
│   │   └── NotFound.tsx
│   ├── components/
│   │   ├── Layout/
│   │   │   ├── Navbar.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   └── Footer.tsx
│   │   ├── Dashboard/
│   │   │   ├── StatCard.tsx
│   │   │   ├── IncidentChart.tsx
│   │   │   ├── AnalystPerformance.tsx
│   │   │   └── Timeline.tsx
│   │   ├── Incidents/
│   │   │   ├── IncidentForm.tsx
│   │   │   ├── IncidentStatus.tsx
│   │   │   ├── EvidenceUpload.tsx
│   │   │   └── AiRecommendations.tsx
│   │   ├── Common/
│   │   │   ├── Modal.tsx
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Select.tsx
│   │   │   ├── Loading.tsx
│   │   │   ├── ErrorBoundary.tsx
│   │   │   └── Toast.tsx
│   │   └── Tables/
│   │       ├── DataTable.tsx
│   │       └── Pagination.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   ├── useIncidents.ts
│   │   ├── useUser.ts
│   │   ├── useNotifications.ts
│   │   └── useDebounce.ts
│   ├── services/
│   │   ├── api.ts
│   │   ├── auth.service.ts
│   │   ├── incident.service.ts
│   │   ├── user.service.ts
│   │   └── analytics.service.ts
│   ├── store/
│   │   ├── authStore.ts
│   │   ├── notificationStore.ts
│   │   └── uiStore.ts
│   ├── types/
│   │   ├── index.ts
│   │   ├── auth.types.ts
│   │   ├── incident.types.ts
│   │   └── api.types.ts
│   ├── utils/
│   │   ├── constants.ts
│   │   ├── formatters.ts
│   │   ├── validators.ts
│   │   └── errors.ts
│   ├── styles/
│   │   ├── globals.css
│   │   └── theme.css
│   ├── App.tsx
│   ├── main.tsx
│   └── vite-env.d.ts
├── public/
│   ├── favicon.ico
│   └── logo.svg
├── .env.example
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tailwind.config.js
└── README.md
```

---

## 9. API LAYER DESIGN

### 9.1 REST Endpoints Structure
```
/api/v1/
├── auth/
│   ├── POST /register
│   ├── POST /login
│   ├── POST /logout
│   ├── POST /refresh-token
│   └── POST /forgot-password
├── users/
│   ├── GET / (list)
│   ├── POST / (create)
│   ├── GET /:id
│   ├── PUT /:id
│   ├── DELETE /:id
│   └── PUT /:id/role (promote/demote)
├── incidents/
│   ├── GET / (list with filters)
│   ├── POST / (create)
│   ├── GET /:id
│   ├── PUT /:id (update)
│   ├── DELETE /:id
│   ├── PUT /:id/assign
│   ├── PUT /:id/status
│   ├── GET /:id/timeline
│   └── GET /search/global
├── evidence/
│   ├── POST /upload
│   ├── GET /incident/:id
│   ├── DELETE /:id
│   └── GET /:id/verify
├── analytics/
│   ├── GET /dashboard/stats
│   ├── GET /incident-trends
│   ├── GET /analyst-performance
│   └── GET /severity-distribution
├── ai/
│   ├── POST /analyze
│   ├── POST /classify
│   └── POST /recommend
└── audit/
    ├── GET /logs
    ├── GET /logs/:id
    └── POST /export
```

### 9.2 Standard Response Format
```typescript
// Success Response
{
  success: true,
  data: {...},
  message: "Operation successful",
  timestamp: "2024-01-15T10:30:00Z"
}

// Error Response
{
  success: false,
  error: {
    code: "VALIDATION_ERROR",
    message: "Invalid input",
    details: [
      { field: "email", message: "Invalid email format" }
    ]
  },
  timestamp: "2024-01-15T10:30:00Z"
}

// Paginated Response
{
  success: true,
  data: [...],
  pagination: {
    page: 1,
    limit: 20,
    total: 150,
    pages: 8
  }
}
```

---

## 10. DEPLOYMENT ARCHITECTURE

### 10.1 Environment Configuration
```
Development:
  - Local PostgreSQL + Redis
  - Mock AI service
  - SMTP for email (local)

Staging:
  - Cloud PostgreSQL (Railway)
  - Staging Redis
  - SendGrid for email
  - Mock AI service

Production:
  - Cloud PostgreSQL (Railway, replicated)
  - Production Redis (Railway)
  - SendGrid for email
  - AI service (OpenAI/Custom)
```

### 10.2 Deployment Pipeline
```
Git Push → GitHub Actions
  ├─ Run Tests (Jest, Supertest)
  ├─ Lint Code (ESLint, Prettier)
  ├─ Build Frontend (Vite)
  ├─ Build Backend (TypeScript)
  └─ Push to Railway
    ├─ Frontend → Railway Static Hosting
    ├─ Backend → Railway Node.js
    └─ Database → Railway PostgreSQL
```

---

## 11. MONITORING & LOGGING

### 11.1 Application Logging
```typescript
// Structured Logging
{
  timestamp: "2024-01-15T10:30:00Z",
  level: "INFO|WARN|ERROR",
  service: "incident-service",
  action: "incident_created",
  userId: "usr_123",
  incidentId: "inc_456",
  duration: "245ms",
  metadata: {...}
}
```

### 11.2 Key Metrics
- Response time (p50, p95, p99)
- Error rate
- Request rate
- Database query performance
- Authentication failures
- Incident creation rate
- User activity

---

## 12. ERROR HANDLING STRATEGY

### 12.1 Error Codes
```
2xx - Success
  200: OK
  201: Created
  204: No Content

4xx - Client Error
  400: Bad Request
  401: Unauthorized
  403: Forbidden
  404: Not Found
  409: Conflict
  422: Unprocessable Entity
  429: Too Many Requests

5xx - Server Error
  500: Internal Server Error
  502: Bad Gateway
  503: Service Unavailable
```

### 12.2 Error Flow
```
Request Error
    ↓
Error Middleware
    ↓
Categorize Error Type
    ├─ Validation Error → 422
    ├─ Auth Error → 401/403
    ├─ Not Found → 404
    ├─ Rate Limited → 429
    └─ Server Error → 500
    ↓
Log Error (with context)
    ↓
Format Response
    ↓
Send to Client
```

---

## Summary

This architecture provides:
✅ **Scalability**: Horizontal scaling ready  
✅ **Security**: Multi-layered security approach  
✅ **Maintainability**: Clean, modular code structure  
✅ **Performance**: Optimized queries and caching  
✅ **Monitoring**: Comprehensive logging and metrics  
✅ **Testability**: Unit, integration, and E2E test ready  
✅ **Deployment**: Railway-ready with CI/CD support  

---

*Last Updated: May 11, 2024*
