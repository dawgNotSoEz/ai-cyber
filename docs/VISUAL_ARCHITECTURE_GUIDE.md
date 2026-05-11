# SentinelX - Visual Architecture Guide

## 1. System Architecture Overview

```
┌────────────────────────────────────────────────────────────┐
│                   CLIENT TIER (Browser)                    │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  React TypeScript SPA (Vite)                         │  │
│  │  - Dashboard, Incidents, Analytics, Users           │  │
│  │  - Dark theme with neon accents                      │  │
│  │  - Responsive design (Mobile, Tablet, Desktop)       │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────┬─────────────────────────────────┬─────────────┘
             │ HTTPS/REST API                  │
             │ Axios + React Query              │
             │                                  │
┌────────────▼──────────────────────────────────▼─────────────┐
│              API GATEWAY TIER (Express.js)                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  REST API v1.0 (40+ endpoints)                       │  │
│  │  - Authentication (JWT + Refresh)                    │  │
│  │  - Rate Limiting & DDoS Protection                   │  │
│  │  - CORS & Security Headers (Helmet)                  │  │
│  │  - Request Logging & Error Handling                  │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────┬────────────────────────────────────────────────┘
             │
┌────────────▼────────────────────────────────────────────────┐
│            BUSINESS LOGIC TIER (Services)                    │
│  ┌──────────────┬──────────────┬──────────────────────────┐ │
│  │ Auth Service │ Incident Mgmt│    AI Analytics Service  │ │
│  │              │ Service      │                          │ │
│  ├──────────────┼──────────────┼──────────────────────────┤ │
│  │ User Service │ Evidence Mgmt│  Notification Service    │ │
│  │              │ Service      │                          │ │
│  └──────────────┴──────────────┴──────────────────────────┘ │
│  ┌──────────────┬──────────────┬──────────────────────────┐ │
│  │ Audit Service│ Cache Service│  Email Service           │ │
│  └──────────────┴──────────────┴──────────────────────────┘ │
└────────────┬────────────────────────────────────────────────┘
             │
┌────────────▼────────────────────────────────────────────────┐
│          DATA PERSISTENCE TIER (Database)                    │
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │  PostgreSQL 14   │  │  Redis 6         │                │
│  │  ├─ Users        │  │  ├─ Sessions     │                │
│  │  ├─ Incidents    │  │  ├─ Permissions │                │
│  │  ├─ Evidence     │  │  ├─ Cache       │                │
│  │  ├─ AI Reports   │  │  └─ Temp Data   │                │
│  │  ├─ Audit Logs   │  └──────────────────┘                │
│  │  └─ Notifications│                                      │
│  └──────────────────┘                                      │
└──────────────────────────────────────────────────────────────┘
```

---

## 2. Request Processing Flow

```
User Action
    ↓
┌─────────────────────────┐
│ Frontend (React)        │
│ - Form validation       │
│ - Loading state         │
│ - Error handling        │
└────────────┬────────────┘
             │ Axios HTTP Request
             ↓
┌─────────────────────────┐
│ Express Middleware      │
│ 1. Logger               │
│ 2. CORS                 │
│ 3. Body Parser          │
│ 4. Sanitization         │
│ 5. Auth Verification    │
│ 6. Rate Limiter         │
│ 7. Validation           │
└────────────┬────────────┘
             │ Validated Request
             ↓
┌─────────────────────────┐
│ Controller              │
│ - Extract parameters    │
│ - Call service          │
│ - Error handling        │
└────────────┬────────────┘
             │ Service Call
             ↓
┌─────────────────────────┐
│ Service Layer           │
│ - Business logic        │
│ - Data validation       │
│ - Call repository       │
│ - Trigger notifications │
└────────────┬────────────┘
             │ Repository Call
             ↓
┌─────────────────────────┐
│ Repository Layer        │
│ - Build query           │
│ - Check cache (Redis)   │
│ - Query database        │
│ - Update cache          │
└────────────┬────────────┘
             │ Database Result
             ↓
┌─────────────────────────┐
│ Cache (Redis)           │
│ - Store for next 5 min  │
│ - Invalidate on update  │
└────────────┬────────────┘
             │ Result returned
             ↓
┌─────────────────────────┐
│ Service Response        │
│ - Format data           │
│ - Create response       │
│ - Log audit             │
└────────────┬────────────┘
             │ JSON Response
             ↓
┌─────────────────────────┐
│ Frontend (React)        │
│ - Update state          │
│ - Render UI             │
│ - Show notification     │
└─────────────────────────┘
```

---

## 3. Authentication Flow

```
User Submits Login
        ↓
   ┌────────────────────────┐
   │ Validate Credentials   │
   │ - Email format         │
   │ - Password length      │
   └────────┬───────────────┘
            ↓
   ┌────────────────────────┐
   │ Hash Check             │
   │ - Bcrypt.compare()     │
   │ - Password matches?    │
   └────────┬───────────────┘
            │ NO → Login fails
            │ YES ↓
   ┌────────────────────────┐
   │ Check Brute Force      │
   │ - Failed attempts < 5? │
   └────────┬───────────────┘
            │ NO → Account locked
            │ YES ↓
   ┌────────────────────────┐
   │ Generate Tokens        │
   │ - Access (15 min)      │
   │ - Refresh (7 days)     │
   │ - Store in DB          │
   └────────┬───────────────┘
            ↓
   ┌────────────────────────┐
   │ Load User & Roles      │
   │ - Fetch from DB        │
   │ - Get permissions      │
   │ - Cache in Redis       │
   └────────┬───────────────┘
            ↓
   ┌────────────────────────┐
   │ Set HTTP-Only Cookie   │
   │ - Refresh token        │
   │ - Secure flag          │
   │ - SameSite: Strict     │
   └────────┬───────────────┘
            ↓
   ┌────────────────────────┐
   │ Send Response          │
   │ - Access token         │
   │ - User info            │
   │ - Permissions array    │
   └────────────────────────┘

Protected Route Request:
        ↓
   Header: Authorization: Bearer <access_token>
        ↓
   ┌────────────────────────┐
   │ Verify JWT             │
   │ - Check signature      │
   │ - Check expiry         │
   └────────┬───────────────┘
            │ Invalid → 401
            │ Expired → Try refresh
            │ Valid ↓
   ┌────────────────────────┐
   │ Attach User to Request │
   │ - req.user = decoded   │
   │ - Check permissions    │
   └────────┬───────────────┘
            │ Missing → 403
            │ OK ↓
   ┌────────────────────────┐
   │ Proceed to Handler     │
   └────────────────────────┘
```

---

## 4. Incident Lifecycle

```
┌──────────────┐
│   REPORTED   │
│ (New)        │
└──────┬───────┘
       │ Auto-analyze with AI
       │ - Severity prediction
       │ - Classification
       │ - Recommendations
       │ - Risk score
       ↓
┌──────────────┐
│ UNDER_REVIEW │
│ (Admin)      │
└──────┬───────┘
       │ Assign analyst
       │ Set due date
       │ Add notes
       ↓
┌──────────────┐
│INVESTIGATING │
│ (Analyst)    │
└──────┬───────┘
       │ Upload evidence
       │ Update status
       │ Add findings
       │ Document timeline
       ↓
┌──────────────┐
│ CONTAINED    │
│ (Analyst)    │
└──────┬───────┘
       │ Implement controls
       │ Document actions
       │ Verify containment
       ↓
┌──────────────┐
│  RESOLVED    │
│ (Analyst)    │
└──────┬───────┘
       │ Verify all actions
       │ Get approval
       │ Document resolution
       ↓
┌──────────────┐
│   CLOSED     │
│ (Admin)      │
└──────────────┘
   Final status
   Archived
```

---

## 5. Database Relationships

```
User (1) ───────────────────── (M) Incident (as creator)
  │
  ├──────────────────────────── (M) Incident (as analyst)
  │
  ├──────────────────────────── (M) AuditLog
  │
  ├──────────────────────────── (M) Evidence
  │
  ├──────────────────────────── (M) Notification
  │
  └──────────────────────────── (1) Role

Role (1) ──────────────────────── (M) Permission
  │
  └──────────────────────────── (M) User

Incident (1) ──────────────────── (M) Evidence
  │
  ├──────────────────────────── (1) AIReport
  │
  ├──────────────────────────── (M) AuditLog
  │
  └──────────────────────────── (M) Notification

AIReport (1) ──────────────────── (1) Incident
```

---

## 6. AI Analysis Pipeline

```
New Incident
    ↓
┌─────────────────────┐
│ Extract Context     │
│ - Title             │
│ - Description       │
│ - Category (if set) │
└────────┬────────────┘
         ↓
┌─────────────────────┐
│ Rule Engine         │
│ - Check keywords    │
│ - Match patterns    │
│ - Calculate score   │
└────────┬────────────┘
         │
    ┌────┴─────────────────────────┬──────────────┐
    ↓                              ↓              ↓
 ┌────────┐                  ┌──────────┐   ┌──────────┐
 │PHISHING│                  │ MALWARE  │   │RANSOMWARE│
 │        │                  │          │   │          │
 │ - Fake │                  │ - Virus  │   │ - Ransom │
 │ - Link │                  │ - Trojan │   │ - Encrypt│
 │ - Login│                  │ - Worm   │   │ - Demand │
 └───┬────┘                  └────┬─────┘   └────┬─────┘
     │                           │              │
     └───────────────────────────┼──────────────┘
                                 ↓
                        ┌─────────────────────┐
                        │ Determine Severity  │
                        │ - Critical          │
                        │ - High              │
                        │ - Medium            │
                        │ - Low               │
                        └────────┬────────────┘
                                 ↓
                        ┌─────────────────────┐
                        │ Calculate Confidence│
                        │ 50 + (indicators*15)│
                        │ Max 100%            │
                        └────────┬────────────┘
                                 ↓
                        ┌─────────────────────┐
                        │ Generate Actions    │
                        │ - Isolate           │
                        │ - Block IP          │
                        │ - Reset passwords   │
                        │ - Alert users       │
                        │ - Preserve evidence │
                        └────────┬────────────┘
                                 ↓
                        ┌─────────────────────┐
                        │ Store AI Report     │
                        │ - Save to database  │
                        │ - Cache result      │
                        │ - Update incident   │
                        └─────────────────────┘
```

---

## 7. Testing Pyramid

```
                    ┌───────┐
                    │  E2E  │  (Playwright)
                    │Tests  │  - Full workflows
                    │  10%  │  - UI interactions
                    └───┬───┘
                        │
                ┌───────┴────────┐
                │Integration     │  (Supertest)
                │Tests           │  - API endpoints
                │ 20%            │  - Database ops
                └───────┬────────┘
                        │
            ┌───────────┴───────────┐
            │Unit Tests             │  (Jest)
            │ 70%                   │  - Services
            │                       │  - Utilities
            │                       │  - Helpers
            └───────────────────────┘

Target Coverage: >80%
Critical Paths: 100% coverage
```

---

## 8. Deployment Pipeline

```
Developer Commits Code
         ↓
   ┌─────────────┐
   │ Git Push    │
   │ to main     │
   └─────┬───────┘
         ↓
   ┌─────────────────────────────┐
   │ GitHub Actions Trigger      │
   │ - Run tests                 │
   │ - Run linter                │
   │ - Build artifacts           │
   └─────┬───────────────────────┘
         │
    ┌────┴────────────────────┐
    ↓                         ↓
FAIL ✗                    PASS ✓
Notify                       │
Developer              ┌──────┴───────────┐
                       ↓                  ↓
                  ┌─────────────┐    ┌─────────────┐
                  │ Build Docker│    │ Deploy      │
                  │ Image       │    │ Frontend    │
                  └─────┬───────┘    └─────┬───────┘
                        │                  │
                  ┌─────┴──────────────────┴─────┐
                  ↓                              ↓
          ┌─────────────┐            ┌─────────────┐
          │ Deploy to   │            │ Deploy to   │
          │ Railway API │            │ Railway App │
          └─────┬───────┘            └─────┬───────┘
                │                          │
          ┌─────┴──────────────────────────┴─────┐
          ↓                                      ↓
    ┌──────────────┐                    ┌──────────────┐
    │ Run DB       │                    │ Setup custom │
    │ Migrations   │                    │ domains      │
    └──────┬───────┘                    └──────┬───────┘
           │                                   │
           └──────────────┬────────────────────┘
                          ↓
                   ┌─────────────┐
                   │ Health Check│
                   │ & Monitoring│
                   └─────────────┘
```

---

## 9. Module Interaction Diagram

```
┌─────────────────────────────────────────────────────┐
│              Frontend (React)                        │
│  - Pages, Components, Hooks, Services, Store        │
└────────────┬────────────────────────────────────────┘
             │ REST API (Axios)
             ↓
┌─────────────────────────────────────────────────────┐
│           Backend (Express.js)                       │
│  ┌───────────────────────────────────────────────┐  │
│  │ Routes & Controllers                          │  │
│  │ - auth.routes, incident.routes, etc.          │  │
│  └───────────┬───────────────────────────────────┘  │
│              │                                       │
│  ┌───────────▼───────────────────────────────────┐  │
│  │ Middleware Stack                              │  │
│  │ - Auth, RBAC, Validation, Error Handler       │  │
│  └───────────┬───────────────────────────────────┘  │
│              │                                       │
│  ┌───────────▼───────────────────────────────────┐  │
│  │ Services (Business Logic)                     │  │
│  │ - Auth Service                                │  │
│  │ - Incident Service                            │  │
│  │ - AI Service                                  │  │
│  │ - Evidence Service                            │  │
│  │ - Notification Service                        │  │
│  │ - Audit Service                               │  │
│  └───────────┬───────────────────────────────────┘  │
│              │                                       │
│  ┌───────────▼───────────────────────────────────┐  │
│  │ Repositories (Data Access)                    │  │
│  │ - User Repository                             │  │
│  │ - Incident Repository                         │  │
│  │ - Evidence Repository                         │  │
│  │ - Audit Repository                            │  │
│  └───────────┬───────────────────────────────────┘  │
└──────────────┼──────────────────────────────────────┘
               │
      ┌────────┴────────┐
      ↓                 ↓
  ┌─────────┐      ┌─────────┐
  │PostgreSQL│      │  Redis  │
  │  14+    │      │   6+    │
  └─────────┘      └─────────┘
```

---

## 10. User Permissions Matrix

```
Role        | Create | Read | Update | Delete | Assign | Admin
─────────────────────────────────────────────────────────────────
ADMIN       |   ✓    |  ✓   |   ✓    |   ✓    |   ✓    |  ✓
ANALYST     |   ✓    |  ✓   |   ✓    |   ✗    |   ✗    |  ✗
REPORTER    |   ✓    |  ✓   |   ✗    |   ✗    |   ✗    |  ✗

Resource-level:
- Report own incidents: ✓
- View own incidents: ✓
- Manage assigned incidents: ✓
- View all (Admin): ✓

Evidence:
- Upload own evidence: ✓
- Delete own evidence: ✓
- Verify integrity: ✓ (Analyst+)

Analytics:
- View own performance: ✓
- View team performance: ✓ (Admin)
- View global analytics: ✓ (Admin)
```

---

## 11. Cache Strategy

```
┌──────────────────┐
│  User Request    │
└────────┬─────────┘
         ↓
    Check Redis?
         │
    ┌────┴────┐
    ↓         ↓
  MISS      HIT
    │         │
    │    ┌────▼─────┐
    │    │ Return   │
    │    │ cached   │
    │    │ data     │
    │    └──────────┘
    │
    ↓
┌───────────────────┐
│ Query Database    │
└────────┬──────────┘
         ↓
┌───────────────────┐
│ Cache in Redis    │
│ - TTL: 5 minutes  │
│ - Key pattern:    │
│   incident:123    │
│   user:456        │
│   stats:*         │
└────────┬──────────┘
         ↓
┌───────────────────┐
│ Return to Client  │
└───────────────────┘

Invalidation:
- On update/delete
- Automatic TTL expiry
- Admin cache clear
```

---

*These visual guides help understand the architecture at a glance!*

*Last Updated: May 11, 2024*
