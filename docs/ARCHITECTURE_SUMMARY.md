# SentinelX - Architecture Summary & Quick Reference

## 📋 Documentation Files Guide

### Core Architecture Documents

| Document | Purpose | Key Info |
|----------|---------|----------|
| **README.md** | Project overview & quick start | Features, tech stack, quick setup |
| **[ARCHITECTURE.md](ARCHITECTURE.md)** | High-level system design | Layers, patterns, scalability |
| **[DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)** | Data models & ER diagram | Tables, relationships, indexes |
| **[API_SPECIFICATIONS.md](API_SPECIFICATIONS.md)** | REST API endpoints | All endpoints, request/response format |
| **[FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md)** | React component design | Components, hooks, state management |
| **[BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md)** | Express server design | Controllers, services, middleware |
| **[DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)** | Setup & deployment | Local, Docker, Railway production |

---

## 🏗️ Architecture at a Glance

### System Layers
```
┌─────────────────────────────┐
│   Presentation (React)      │  ← 5,000 lines
├─────────────────────────────┤
│   API Gateway (Express)     │  ← 8,000 lines
├─────────────────────────────┤
│   Business Logic (Services) │  ← 4,000 lines
├─────────────────────────────┤
│   Data Access (Repositories)│  ← 2,000 lines
├─────────────────────────────┤
│   PostgreSQL + Redis        │  ← 12 tables
└─────────────────────────────┘
```

### Key Technologies
- **Frontend**: React 18 + TypeScript + Tailwind
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Redis
- **Deployment**: Railway + Docker + GitHub Actions
- **Security**: JWT + Bcrypt + Helmet + CORS

---

## 📊 Database Design

### Core Tables
1. **Users** - User accounts with roles
2. **Roles & Permissions** - RBAC system
3. **Incidents** - Core incident data
4. **Evidence** - Forensic files
5. **AIReports** - AI analysis results
6. **AuditLogs** - Action history
7. **Notifications** - User notifications
8. **RefreshTokens** - Session management

### Key Relationships
- 1 User : M Incidents (creator & analyst)
- 1 Incident : M Evidence
- 1 Incident : 1 AIReport
- 1 User : M AuditLogs
- 1 User : M Notifications

See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for full ER diagram.

---

## 🛣️ API Structure

### Base Path
```
https://api.sentinelx.com/api/v1
```

### Endpoint Categories
- **/auth** - Authentication (Register, Login, Token)
- **/users** - User management
- **/incidents** - Incident CRUD operations
- **/evidence** - File uploads & forensics
- **/analytics** - Dashboard & reporting
- **/ai** - AI analysis
- **/audit** - Audit logs

### Response Format
```json
{
  "success": true,
  "data": { ... },
  "pagination": { "page": 1, "limit": 20, "total": 100 },
  "message": "Operation successful",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

See [API_SPECIFICATIONS.md](API_SPECIFICATIONS.md) for all 40+ endpoints.

---

## 🎨 Frontend Structure

### Component Organization
```
Pages (Routes)
  ├── Layout Components
  ├── Container Components (Logic)
  └── Presentational Components (UI)

Common Components
  ├── Forms (Input, Select, Button)
  ├── Tables (DataTable, Pagination)
  ├── Modals
  └── Notifications (Toast)
```

### State Management
- **Global**: Zustand (Auth, UI, Notifications)
- **Server**: React Query (API data)
- **Local**: useState (Forms, toggles)

See [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) for React patterns.

---

## ⚙️ Backend Structure

### Request Flow
```
Route → Middleware (Auth/Validation) → Controller → Service → Repository → Database
         ↑                                              ↓
         └──────────── Error Handler ──────────────────┘
```

### Middleware Stack
1. Security (Helmet, CORS)
2. Logging
3. Body Parser & Sanitization
4. Rate Limiting
5. Authentication (JWT)
6. Authorization (RBAC)
7. Validation
8. Error Handler

### Design Patterns
- **Layered Architecture** (Controllers → Services → Repositories)
- **Repository Pattern** (Data access abstraction)
- **Dependency Injection** (Service dependencies)
- **Error Handling** (Custom error classes)
- **Logging** (Winston logger)

See [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) for Express patterns.

---

## 🔒 Security Implementation

### Authentication
- JWT tokens (15 min access, 7 days refresh)
- Bcrypt password hashing (10 rounds)
- Email verification required
- Brute-force protection (5 attempts → 15 min lockout)

### Authorization
- Role-based access control (Admin, Analyst, Reporter)
- Permission-based middleware
- Resource-level access checks

### Data Protection
- Input sanitization (XSS prevention)
- SQL injection prevention (Prisma ORM)
- CSRF token validation
- Helmet security headers
- Rate limiting (100 req/min per user)

### Audit & Compliance
- Immutable audit logs
- 7-year retention policy
- User attribution for all actions
- Change tracking (old/new values)

---

## 🚀 Deployment Strategy

### Environments
```
Development
  ├── Local PostgreSQL
  ├── Local Redis
  └── Mock AI service

Staging
  ├── Railway PostgreSQL
  ├── Railway Redis
  └── SendGrid email

Production
  ├── Railway PostgreSQL (replicated)
  ├── Railway Redis (replicated)
  ├── SendGrid email
  └── OpenAI / Custom AI service
```

### Deployment Process
1. Push to GitHub
2. GitHub Actions runs tests & linting
3. Builds Docker images
4. Deploys to Railway (automatic)
5. Runs database migrations
6. Health check verification

See [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) for setup.

---

## 📈 Performance Optimization

### Frontend
- Code splitting with React.lazy
- Memoization with React.memo
- React Query caching
- Lazy loading images
- CSS minification

### Backend
- Database indexing (20+ indexes)
- Redis caching (sessions, user roles)
- Connection pooling (Prisma)
- Query optimization (select needed fields)
- Pagination (limit 20-50 items)

### Database
```sql
-- Key Indexes
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_created_at ON incidents(created_at DESC);
CREATE INDEX idx_incidents_assigned ON incidents(assigned_analyst_id);
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);
```

---

## 🧪 Testing Coverage

### Frontend Tests
- Component tests (React Testing Library)
- Hook tests
- Service tests
- E2E tests (Playwright)

### Backend Tests
- Unit tests (Jest)
- Integration tests (Supertest)
- API endpoint tests
- Service logic tests

**Target**: >80% code coverage

---

## 📊 Database Optimization

### Query Patterns
```typescript
// Bad: N+1 query problem
for (const incident of incidents) {
  const analyst = await getUser(incident.assigned_analyst_id);
}

// Good: Use includes
const incidents = await prisma.incident.findMany({
  include: { assigned_analyst: true }
});

// Good: Select only needed fields
const incidents = await prisma.incident.findMany({
  select: {
    id: true,
    title: true,
    status: true,
    assigned_analyst: { select: { full_name: true } }
  }
});
```

### Connection Pool Settings
```typescript
// Prisma connection pool (default)
// max_connections: 2
// min_connections: 1
// acquire_timeout: 40s
// release_timeout: 30s
```

---

## 🔄 Scalability Architecture

### Horizontal Scaling
- Stateless API servers (multiple instances)
- Load balancer (Railway handles this)
- Database read replicas
- Redis clustering (future)

### Vertical Scaling
- Increase Railway resources
- Database performance tuning
- Cache optimization

### Data Scaling
- Pagination (avoid loading all data)
- Archive old incidents (after 2 years)
- Log rotation (keep 1 year active)

---

## 🛠️ Development Workflow

### Local Setup (5 minutes)
```bash
# Clone & install
git clone <repo>
cd sentinelx && npm install

# Start databases
docker-compose up -d

# Setup backend
cd backend
npx prisma migrate dev
npm run dev

# Setup frontend (new terminal)
cd frontend
npm run dev
```

### Branch Naming
```
feat/add-incident-filters
fix/auth-token-expiry
docs/update-readme
test/add-incident-tests
refactor/simplify-ai-service
```

### Commit Convention
```
feat(incidents): add severity filter dropdown
fix(auth): extend token expiry to 1 hour
docs(api): update incident endpoints
test(incident): add create incident test
```

---

## 📋 Code Quality Checklist

### Before Committing
- [ ] Tests pass (`npm run test`)
- [ ] Linter passes (`npm run lint`)
- [ ] No TypeScript errors (`npm run type-check`)
- [ ] Code formatted (`npm run format`)
- [ ] Documentation updated

### Before Merging PR
- [ ] Code review approved
- [ ] >80% test coverage
- [ ] No security issues
- [ ] Performance tested
- [ ] Documentation complete

---

## 🐛 Common Issues & Solutions

### Backend Won't Start
```bash
# Clear and reinstall
rm -rf node_modules
npm install
npm run dev

# Check database
psql -U sentinelx -h localhost
npx prisma db push
```

### API Can't Connect to Database
```bash
# Verify connection string
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL

# Reset (development only)
npx prisma migrate reset
```

### Frontend Can't Call API
```bash
# Verify API URL in .env
VITE_API_URL=http://localhost:3001/api/v1

# Test API health
curl http://localhost:3001/health
```

---

## 📚 Learning Resources

### Concepts Covered
- Full-stack web development
- REST API design
- Database design & optimization
- Authentication & authorization
- Security best practices
- Testing strategies
- DevOps & deployment
- System design & scalability

### Tech Deep Dives
- React hooks & state management
- Express middleware patterns
- Prisma ORM best practices
- PostgreSQL performance tuning
- JWT implementation
- AI rule-based classification

---

## 🎯 Project Goals

✅ **Production-Ready**
- Enterprise-grade code
- Security best practices
- Comprehensive testing
- Full documentation

✅ **Scalable**
- Horizontal scaling support
- Database optimization
- Caching layer
- Microservice-ready architecture

✅ **Maintainable**
- Clean code structure
- TypeScript types
- Clear separation of concerns
- Well-documented

✅ **Deployable**
- Docker containerization
- CI/CD pipeline
- Railway ready
- Environment configuration

---

## 📞 Quick Links

| Resource | Link |
|----------|------|
| Project Root | `/sentinelx` |
| Frontend | `/sentinelx/frontend` |
| Backend | `/sentinelx/backend` |
| Documentation | `/sentinelx/docs` |
| Docker Compose | `/sentinelx/docker-compose.yml` |

---

## 📝 Version History

| Version | Date | Changes |
|---------|------|---------|
| 1.0.0 | May 11, 2024 | Initial architecture design |
| TBD | TBD | Implementation phase |
| TBD | TBD | Testing & optimization |
| TBD | TBD | Production deployment |

---

## 🎓 Educational Value

This project is designed as a comprehensive learning experience covering:

1. **System Design** - Design complex systems at scale
2. **Full-Stack Development** - Frontend + Backend + Database
3. **Security** - Implement security best practices
4. **DevOps** - Containerization & deployment
5. **Project Management** - Architecture planning, documentation
6. **Best Practices** - Clean code, testing, performance

---

*Last Updated: May 11, 2024*  
*SentinelX - AI-Powered Cyber Incident Management System*
