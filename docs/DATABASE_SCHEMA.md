# SentinelX - Database Schema & Design

## Entity Relationship Diagram (ER Diagram)

```
                    ┌─────────────────┐
                    │     Users       │
                    ├─────────────────┤
                    │ id (PK)         │
                    │ email           │◄─┐
                    │ password_hash   │  │ 1
                    │ full_name       │  │
                    │ organization    │  │
                    │ role_id (FK)    │──┼──────┐
                    │ is_active       │  │      │
                    │ email_verified  │  │      │
                    │ created_at      │  │      │
                    │ updated_at      │  │      │
                    └─────────────────┘  │      │
                           ▲             │      │
                           │1            │      │
                           │             │      │
                    ┌──────┴─────┐       │      │
                    │            │       │      │
                   *│           *│       │      │
          ┌─────────────────┐   │       │      │
          │  AuditLogs      │   │       │      │
          ├─────────────────┤   │       │      │
          │ id (PK)         │   │       │      │
          │ user_id (FK)    │───┘       │      │
          │ action          │           │      │
          │ entity_type     │           │      │
          │ entity_id       │           │      │
          │ old_values      │           │      │
          │ new_values      │           │      │
          │ timestamp       │           │      │
          └─────────────────┘           │      │
                                        │      │
                                        │      │
                    ┌─────────────────┐ │      │
                    │     Roles       │ │      │
                    ├─────────────────┤ │      │
                    │ id (PK)         │ │      │
                    │ name            │◄┤      │
                    │ description     │ │      │
                    │ permissions     │ │      │
                    │ created_at      │ │      │
                    └─────────────────┘ │      │
                                        │      │
                                        │      │
         ┌──────────────────────────────┤      │
         │                              │      │
         │1                             │      │
         │                          1   │
    ┌────────────────────────────────┐  │  ┌─────────────────┐
    │      Incidents              │  │  │
    ├────────────────────────────────┤  │  │  Permissions    │
    │ id (PK)                        │  │  ├─────────────────┤
    │ incident_id_display            │  │  │ id (PK)         │
    │ title                          │  │  │ name            │
    │ description                    │  │  │ resource        │
    │ category                       │  │  │ action          │
    │ severity                       │  └──► description     │
    │ status                         │     │ created_at      │
    │ created_by_id (FK) ────────────┼─────┘ └─────────────────┘
    │ assigned_analyst_id (FK) ──┐   │
    │ risk_score                 │   │
    │ evidence_chain_of_custody  │   │
    │ ai_analysis_report_id(FK)  │   │
    │ created_at                 │   │
    │ updated_at                 │   │
    │ resolved_at                │   │
    └────────────────────────────────┘   │
         ▲           ▲            ▲      │
         │           │            │      │
         │*         *│           *│      │
         │           │            │      │
    ┌────┴─────┐ ┌───┴──────┐ ┌──┴──────────────┐
    │           │ │          │ │                 │
    │           │ │          │ │                 │
┌────────────────┐ ├──────────────────┐   ┌──────────────────┐
│    Evidence    │ │  Notifications   │   │   AI Reports     │
├────────────────┤ ├──────────────────┤   ├──────────────────┤
│ id (PK)        │ │ id (PK)          │   │ id (PK)          │
│ incident_id(FK)│ │ incident_id(FK)  │   │ incident_id(FK)  │
│ file_name      │ │ user_id(FK)      │   │ severity         │
│ file_path      │ │ type             │   │ confidence       │
│ file_size      │ │ title            │   │ classification   │
│ mime_type      │ │ message          │   │ recommended_acti │
│ file_hash      │ │ read             │   │ reasoning        │
│ uploaded_by_id │ │ created_at       │   │ threats_detected │
│ upload_time    │ │ read_at          │   │ created_at       │
│ metadata       │ └──────────────────┘   └──────────────────┘
│ chain_of_custo │
│ updated_at     │
└────────────────┘
```

---

## Prisma Schema Definition

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ============================================
// USERS & AUTHENTICATION
// ============================================

model User {
  id                    String              @id @default(cuid())
  email                 String              @unique @db.VarChar(255)
  password_hash         String              @db.VarChar(255)
  full_name             String              @db.VarChar(255)
  organization          String              @db.VarChar(255)
  profile_picture_url   String?             @db.VarChar(500)
  
  // Authentication fields
  email_verified        Boolean             @default(false)
  email_verified_at     DateTime?
  email_verification_token String?          @unique @db.VarChar(255)
  email_verification_expires DateTime?
  
  password_reset_token  String?             @unique @db.VarChar(255)
  password_reset_expires DateTime?
  
  last_login            DateTime?
  last_login_ip         String?             @db.VarChar(50)
  failed_login_attempts Int                 @default(0)
  account_locked_until  DateTime?
  
  // Role & Permissions
  role_id               String
  role                  Role                @relation(fields: [role_id], references: [id])
  
  is_active             Boolean             @default(true)
  
  // Relationships
  created_incidents     Incident[]          @relation("created_by")
  assigned_incidents    Incident[]          @relation("assigned_to")
  uploaded_evidence     Evidence[]
  audit_logs            AuditLog[]          @relation("audited_by")
  notifications         Notification[]
  refresh_tokens        RefreshToken[]
  
  // Timestamps
  created_at            DateTime            @default(now())
  updated_at            DateTime            @updatedAt

  @@index([email])
  @@index([role_id])
  @@index([is_active])
  @@index([created_at])
}

model Role {
  id                    String              @id @default(cuid())
  name                  String              @unique @db.VarChar(50)
  description           String?             @db.Text
  permissions           Permission[]
  users                 User[]
  created_at            DateTime            @default(now())
  
  @@index([name])
}

model Permission {
  id                    String              @id @default(cuid())
  name                  String              @unique @db.VarChar(100)
  resource              String              @db.VarChar(100)
  action                String              @db.VarChar(50)
  description           String?             @db.Text
  roles                 Role[]
  created_at            DateTime            @default(now())
  
  @@unique([resource, action])
  @@index([resource])
}

model RefreshToken {
  id                    String              @id @default(cuid())
  user_id               String
  user                  User                @relation(fields: [user_id], references: [id], onDelete: Cascade)
  token                 String              @unique @db.VarChar(500)
  expires_at            DateTime
  revoked               Boolean             @default(false)
  revoked_at            DateTime?
  created_at            DateTime            @default(now())
  
  @@index([user_id])
  @@index([expires_at])
}

// ============================================
// INCIDENTS
// ============================================

model Incident {
  id                    String              @id @default(cuid())
  incident_id_display   String              @unique @db.VarChar(20)
  
  title                 String              @db.VarChar(255)
  description           String              @db.Text
  
  category              IncidentCategory    @db.VarChar(50)
  severity              IncidentSeverity    @default(MEDIUM)
  status                IncidentStatus      @default(REPORTED)
  risk_score            Float               @default(0) // 0-100
  
  // Assignment
  created_by_id         String
  created_by            User                @relation("created_by", fields: [created_by_id], references: [id])
  
  assigned_analyst_id   String?
  assigned_analyst      User?               @relation("assigned_to", fields: [assigned_analyst_id], references: [id])
  
  assigned_at           DateTime?
  due_date              DateTime?
  
  // Evidence & Chain of Custody
  evidence              Evidence[]
  chain_of_custody      String?             @db.Text // JSON: [{user, action, timestamp}]
  
  // AI Analysis
  ai_report_id          String?
  ai_report             AIReport?           @relation(fields: [ai_report_id], references: [id])
  
  // Investigation Details
  investigation_notes   String?             @db.Text
  containment_actions   String?             @db.Text // JSON array
  remediation_actions   String?             @db.Text // JSON array
  
  // Resolution
  resolved_at           DateTime?
  closed_at             DateTime?
  resolution_notes      String?             @db.Text
  
  // Relationships
  notifications         Notification[]
  audit_logs            AuditLog[]
  
  // Timestamps
  created_at            DateTime            @default(now())
  updated_at            DateTime            @updatedAt

  @@index([status])
  @@index([severity])
  @@index([created_by_id])
  @@index([assigned_analyst_id])
  @@index([created_at])
  @@index([updated_at])
  @@fulltext([title, description])
}

enum IncidentCategory {
  PHISHING
  MALWARE
  RANSOMWARE
  DATA_BREACH
  WEB_ATTACK
  NETWORK_INTRUSION
  SOCIAL_ENGINEERING
  CREDENTIAL_THEFT
  INSIDER_THREAT
  DDOS
  SQL_INJECTION
  OTHER
}

enum IncidentSeverity {
  LOW
  MEDIUM
  HIGH
  CRITICAL
}

enum IncidentStatus {
  REPORTED
  UNDER_REVIEW
  INVESTIGATING
  CONTAINED
  RESOLVED
  CLOSED
}

// ============================================
// EVIDENCE & FORENSICS
// ============================================

model Evidence {
  id                    String              @id @default(cuid())
  incident_id           String
  incident              Incident            @relation(fields: [incident_id], references: [id], onDelete: Cascade)
  
  file_name             String              @db.VarChar(255)
  file_path             String              @db.VarChar(500) // S3 path or local path
  file_size             BigInt              // bytes
  mime_type             String              @db.VarChar(100)
  
  // Hash for integrity verification
  file_hash             String              @db.VarChar(64) // SHA256 hex
  hash_algorithm        String              @default("SHA256") @db.VarChar(20)
  
  // Metadata
  uploaded_by_id        String
  uploaded_by           User                @relation(fields: [uploaded_by_id], references: [id])
  upload_time           DateTime            @default(now())
  
  // Chain of Custody
  chain_of_custody      String              @db.Text // JSON: [{user, action, timestamp}]
  
  // Description
  description           String?             @db.Text
  tags                  String              @default("[]") @db.Text // JSON array
  
  // Expiry/Retention
  retention_until       DateTime?
  
  created_at            DateTime            @default(now())
  updated_at            DateTime            @updatedAt

  @@index([incident_id])
  @@index([uploaded_by_id])
  @@index([upload_time])
  @@index([file_hash])
}

// ============================================
// AI ANALYSIS & RECOMMENDATIONS
// ============================================

model AIReport {
  id                    String              @id @default(cuid())
  incident_id           String              @unique
  incident              Incident?
  
  // Severity & Classification
  predicted_severity    IncidentSeverity
  confidence            Float               @db.Decimal(5, 2) // 0-100
  classification        String              @db.VarChar(100)
  
  // Analysis Details
  reasoning             String              @db.Text
  key_indicators        String              @db.Text // JSON array
  threats_detected      String              @db.Text // JSON array
  
  // Recommendations
  recommended_actions   String              @db.Text // JSON array
  isolation_required    Boolean
  credential_reset      Boolean
  ip_blocks_recommended String?             @db.Text // JSON array
  
  // Metadata
  analysis_engine       String              @default("rule_engine") @db.VarChar(50)
  analysis_timestamp    DateTime            @default(now())
  
  created_at            DateTime            @default(now())
  updated_at            DateTime            @updatedAt

  @@index([incident_id])
  @@index([confidence])
  @@index([analysis_timestamp])
}

// ============================================
// NOTIFICATIONS
// ============================================

model Notification {
  id                    String              @id @default(cuid())
  user_id               String
  user                  User                @relation(fields: [user_id], references: [id], onDelete: Cascade)
  
  incident_id           String?
  incident              Incident?           @relation(fields: [incident_id], references: [id], onDelete: SetNull)
  
  notification_type    NotificationType
  title                 String              @db.VarChar(255)
  message               String              @db.Text
  
  // Read status
  read                  Boolean             @default(false)
  read_at               DateTime?
  
  // Channels
  channels              String              @default("[]") @db.Text // JSON: ["in_app", "email", "webhook"]
  
  created_at            DateTime            @default(now())
  expires_at            DateTime            // Auto delete after expiry

  @@index([user_id])
  @@index([incident_id])
  @@index([created_at])
  @@index([read])
}

enum NotificationType {
  NEW_INCIDENT
  INCIDENT_ASSIGNED
  INCIDENT_UPDATED
  INCIDENT_CLOSED
  CRITICAL_SEVERITY
  EVIDENCE_UPLOADED
  DEADLINE_APPROACHING
  ASSIGNMENT_CHANGED
  SYSTEM_ALERT
}

// ============================================
// AUDIT LOGGING
// ============================================

model AuditLog {
  id                    String              @id @default(cuid())
  
  // User who performed action
  user_id               String
  user                  User                @relation("audited_by", fields: [user_id], references: [id])
  
  // Action details
  action                AuditAction
  entity_type           String              @db.VarChar(100) // User, Incident, Evidence, etc.
  entity_id             String              @db.VarChar(100)
  
  // Change tracking
  old_values            String?             @db.Text // JSON
  new_values            String?             @db.Text // JSON
  
  // Metadata
  ip_address            String?             @db.VarChar(50)
  user_agent            String?             @db.Text
  status_code           Int?
  error_message         String?             @db.Text
  
  timestamp             DateTime            @default(now())

  @@index([user_id])
  @@index([action])
  @@index([entity_type])
  @@index([timestamp])
  @@index([entity_id])
}

enum AuditAction {
  LOGIN
  LOGOUT
  REGISTER
  UPDATE_PROFILE
  CREATE_INCIDENT
  UPDATE_INCIDENT
  ASSIGN_INCIDENT
  UPLOAD_EVIDENCE
  CHANGE_ROLE
  PROMOTE_USER
  DEMOTE_USER
  DELETE_USER
  UPDATE_SETTINGS
  GENERATE_REPORT
  ACCESS_DENIED
}

// ============================================
// ANALYTICS & DASHBOARD
// ============================================

model IncidentAnalytics {
  id                    String              @id @default(cuid())
  
  date                  DateTime            @unique
  
  // Counts
  total_incidents       Int
  new_incidents         Int
  closed_incidents      Int
  
  // Severity breakdown
  critical_count        Int
  high_count            Int
  medium_count          Int
  low_count             Int
  
  // Category breakdown
  category_breakdown    String              @db.Text // JSON
  
  // Performance metrics
  avg_resolution_time   Float               // in hours
  avg_investigation_time Float              // in hours
  
  // Analyst metrics
  analyst_performance   String              @db.Text // JSON array of analyst stats
  
  created_at            DateTime            @default(now())
  updated_at            DateTime            @updatedAt

  @@index([date])
}

// ============================================
// SYSTEM CONFIGURATION
// ============================================

model SystemConfig {
  id                    String              @id @default(cuid())
  
  key                   String              @unique @db.VarChar(100)
  value                 String              @db.Text
  description           String?             @db.Text
  
  is_sensitive          Boolean             @default(false)
  
  updated_by_id         String?
  
  updated_at            DateTime            @updatedAt
  created_at            DateTime            @default(now())

  @@index([key])
}
```

---

## Database Indexes Strategy

### Primary Indexes (Performance Critical)

```sql
-- Incidents queries
CREATE INDEX idx_incidents_status_created ON incidents(status, created_at DESC);
CREATE INDEX idx_incidents_assigned ON incidents(assigned_analyst_id, status);
CREATE INDEX idx_incidents_severity ON incidents(severity, created_at DESC);

-- Users queries
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role_id, is_active);

-- Evidence queries
CREATE INDEX idx_evidence_incident ON evidence(incident_id, upload_time DESC);
CREATE INDEX idx_evidence_hash ON evidence(file_hash);

-- Audit logs queries
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_user_action ON audit_logs(user_id, action, timestamp);

-- Notifications queries
CREATE INDEX idx_notifications_user_read ON notifications(user_id, read, created_at DESC);

-- Analytics queries
CREATE INDEX idx_analytics_date ON incident_analytics(date DESC);
```

### Full-Text Search Indexes

```sql
-- For incident title & description search
CREATE FULLTEXT INDEX idx_incidents_fulltext ON incidents(title, description);
```

---

## Entity Descriptions

### Users Table
- **Purpose**: Store user account information
- **Cardinality**: One user per email
- **Key Fields**: 
  - `email` - Unique identifier
  - `role_id` - Links to role (Admin, Analyst, Reporter)
  - `email_verified` - Verification status
  - `failed_login_attempts` - Brute-force tracking

### Incidents Table
- **Purpose**: Core incident data
- **Cardinality**: Many incidents per user (creator and analyst)
- **Key Fields**:
  - `incident_id_display` - Human-readable ID (e.g., INC-2024-001)
  - `severity` - Enum: LOW, MEDIUM, HIGH, CRITICAL
  - `status` - Workflow: REPORTED → UNDER_REVIEW → INVESTIGATING → CONTAINED → RESOLVED → CLOSED
  - `category` - Attack type classification
  - `ai_report_id` - Links to AI analysis

### Evidence Table
- **Purpose**: Track forensic evidence files
- **Cardinality**: Many evidence per incident
- **Key Fields**:
  - `file_hash` - SHA256 for integrity verification
  - `chain_of_custody` - JSON audit trail
  - `retention_until` - Automatic data retention policy

### AIReport Table
- **Purpose**: Store AI analysis results
- **Cardinality**: One report per incident (unique constraint)
- **Key Fields**:
  - `predicted_severity` - ML prediction
  - `confidence` - 0-100 confidence score
  - `recommended_actions` - Remediation suggestions

### AuditLog Table
- **Purpose**: Immutable audit trail
- **Cardinality**: Many logs per action
- **Key Fields**:
  - `action` - Enum of trackable actions
  - `old_values/new_values` - Change tracking
  - `timestamp` - Immutable timestamp

---

## Data Retention Policies

### User Data
- **Active Users**: Keep indefinitely
- **Deleted Users**: Anonymize within 30 days

### Incident Data
- **Closed Incidents**: Keep for 2 years minimum
- **Evidence Files**: Keep per incident retention_until

### Audit Logs
- **Keep**: 7 years (compliance requirement)
- **Archive**: After 1 year to cold storage

### Notifications
- **Keep**: 30 days, then auto-delete

---

## Migration Strategy

```bash
# Create Prisma schema
npx prisma init

# Create migration
npx prisma migrate dev --name init

# Deploy to production
npx prisma migrate deploy

# View schema
npx prisma studio
```

---

## Performance Considerations

1. **Pagination**: Always paginate incident/evidence queries (limit 20-50)
2. **Lazy Loading**: Load evidence after incident detail loads
3. **Caching**: Cache user roles and permissions in Redis
4. **Connection Pooling**: Use Prisma connection pooling
5. **Query Optimization**: Use `select()` to fetch only needed fields

---

*Last Updated: May 11, 2024*
