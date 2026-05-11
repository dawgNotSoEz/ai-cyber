# SentinelX - Deployment & Setup Guide

## 1. Local Development Setup

### 1.1 Prerequisites

- **Node.js**: v18+ (Download from https://nodejs.org)
- **PostgreSQL**: v14+ (Docker recommended)
- **Redis**: v6+ (Docker recommended)
- **Git**: Latest version
- **Yarn** or **npm**: v9+

### 1.2 Database Setup with Docker

```bash
# Start PostgreSQL
docker run --name sentinelx-postgres \
  -e POSTGRES_USER=sentinelx \
  -e POSTGRES_PASSWORD=SecurePass123! \
  -e POSTGRES_DB=sentinelx \
  -p 5432:5432 \
  -d postgres:15-alpine

# Start Redis
docker run --name sentinelx-redis \
  -p 6379:6379 \
  -d redis:7-alpine

# Verify connections
psql -U sentinelx -h localhost -d sentinelx
redis-cli ping  # Should return PONG
```

### 1.3 Backend Setup

```bash
# Clone repository
git clone <repo-url>
cd sentinelx/backend

# Install dependencies
npm install

# Setup environment
cp .env.example .env.local

# Configure .env.local
DATABASE_URL=postgresql://sentinelx:SecurePass123!@localhost:5432/sentinelx
REDIS_URL=redis://localhost:6379

# Run migrations
npx prisma migrate dev

# Seed database (optional)
npx prisma db seed

# Start server
npm run dev
# Server runs on http://localhost:3001
```

### 1.4 Frontend Setup

```bash
# Navigate to frontend
cd sentinelx/frontend

# Install dependencies
npm install

# Setup environment
cp .env.example .env.local

# Configure .env.local
VITE_API_URL=http://localhost:3001/api/v1

# Start development server
npm run dev
# App runs on http://localhost:5173
```

### 1.5 Verify Setup

**Backend**:
```bash
curl http://localhost:3001/health
# Response: {"status": "ok"}
```

**Frontend**:
Open browser: http://localhost:5173

---

## 2. Docker Compose Setup

### 2.1 Development Docker Compose

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: sentinelx-postgres
    environment:
      POSTGRES_USER: sentinelx
      POSTGRES_PASSWORD: SecurePass123!
      POSTGRES_DB: sentinelx
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U sentinelx"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: sentinelx-redis
    ports:
      - "6379:6379"
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: sentinelx-backend
    ports:
      - "3001:3001"
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://sentinelx:SecurePass123!@postgres:5432/sentinelx
      REDIS_URL: redis://redis:6379
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    volumes:
      - ./backend/src:/app/src
    command: npm run dev

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    container_name: sentinelx-frontend
    ports:
      - "5173:5173"
    environment:
      VITE_API_URL: http://localhost:3001/api/v1
    volumes:
      - ./frontend/src:/app/src
    command: npm run dev

volumes:
  postgres_data:
```

**Run Docker Compose**:
```bash
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

---

## 3. Production Deployment on Railway

### 3.1 Railway Account Setup

1. Create account at https://railway.app
2. Connect GitHub repository
3. Create new project

### 3.2 Environment Variables Setup

**Create `.env.production`**:
```bash
NODE_ENV=production
LOG_LEVEL=info

# Generate strong secrets
# Use: openssl rand -base64 32
JWT_SECRET=<generate_random_secret>
JWT_REFRESH_SECRET=<generate_random_secret>

# SMTP Configuration
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<sendgrid_api_key>

# AWS S3
AWS_ACCESS_KEY_ID=<your_access_key>
AWS_SECRET_ACCESS_KEY=<your_secret_key>
AWS_S3_BUCKET=sentinelx-prod
AWS_REGION=us-east-1

# Frontend URL
FRONTEND_URL=https://sentinelx.railwayapp.io

# API URL
API_URL=https://sentinelx-api.railwayapp.io
```

### 3.3 Backend Deployment

**1. Create Dockerfile**:
```dockerfile
# backend/Dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma

EXPOSE 3000

CMD ["node", "dist/server.js"]
```

**2. Create `railway.json`**:
```json
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "dockerfile"
  },
  "deploy": {
    "startCommand": "npm run start",
    "restartPolicyMaxRetries": 5
  }
}
```

**3. Deploy Backend**:
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Deploy
railway up
```

**4. Set Environment Variables in Railway Dashboard**:
- Go to project settings
- Add all environment variables
- Set `DATABASE_URL` to Railway PostgreSQL connection string

### 3.4 PostgreSQL Setup

**1. Create PostgreSQL plugin**:
- In Railway dashboard: Add service → Database → PostgreSQL
- Configure storage and resources

**2. Run migrations**:
```bash
# In Railway remote terminal
npx prisma migrate deploy
```

### 3.5 Redis Setup

**1. Create Redis plugin**:
- In Railway dashboard: Add service → Database → Redis

**2. Get connection string**:
- Copy Redis connection URL from Railway dashboard
- Add to environment variables as `REDIS_URL`

### 3.6 Frontend Deployment

**1. Build frontend**:
```bash
cd frontend
npm run build
```

**2. Deploy to Railway**:
```bash
# Create railway.json for frontend
cat > railway.json << 'EOF'
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "nodejs",
    "buildCommand": "npm run build"
  },
  "deploy": {
    "startCommand": "npm run preview"
  }
}
EOF

railway deploy
```

**3. Or use Railway Static**:
- After building (`npm run build`), deploy `dist` folder to Railway Static

### 3.7 Custom Domain Setup

**1. Configure Domain**:
- Railway Dashboard → Project → Settings → Domains
- Add custom domain: `api.yourdomain.com`
- Add custom domain: `app.yourdomain.com`

**2. DNS Configuration**:
```
api.yourdomain.com CNAME sentinelx-api.railwayapp.io
app.yourdomain.com CNAME sentinelx-app.railwayapp.io
```

---

## 4. Database Migrations

### 4.1 Create Migration

```bash
# Create new migration
npx prisma migrate dev --name add_new_field

# This will:
# 1. Update schema.prisma
# 2. Generate migration file
# 3. Run migration on dev database
```

### 4.2 Deploy Migration

```bash
# To production/staging
npx prisma migrate deploy

# Reset database (dev only!)
npx prisma migrate reset
```

### 4.3 View Database

```bash
# Open Prisma Studio
npx prisma studio
# Opens at http://localhost:5555
```

---

## 5. Environment Variables Reference

### Development
```bash
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://user:pass@localhost:5432/sentinelx
REDIS_URL=redis://localhost:6379
FRONTEND_URL=http://localhost:5173
```

### Production (Railway)
```bash
NODE_ENV=production
JWT_SECRET=<strong_random_string>
JWT_REFRESH_SECRET=<strong_random_string>
DATABASE_URL=<railway_postgres_url>
REDIS_URL=<railway_redis_url>
FRONTEND_URL=https://yourdomain.com
SMTP_HOST=smtp.sendgrid.net
AWS_ACCESS_KEY_ID=<key>
AWS_SECRET_ACCESS_KEY=<secret>
```

---

## 6. Health Checks & Monitoring

### 6.1 Health Check Endpoint

```bash
GET /health

# Response
{
  "status": "ok",
  "database": "connected",
  "redis": "connected",
  "uptime": 3600
}
```

### 6.2 Railway Logs

```bash
# View logs
railway logs

# Filter by service
railway logs --service backend
```

### 6.3 Performance Monitoring

- **Railway Dashboard**: View CPU, memory, disk usage
- **Application Logs**: Check Winston logs in Railway
- **Database Performance**: Use PostgreSQL query analyzer

---

## 7. Backup & Restore

### 7.1 Database Backup

```bash
# Export database
pg_dump -U sentinelx -h localhost -d sentinelx > backup.sql

# Restore database
psql -U sentinelx -h localhost -d sentinelx < backup.sql
```

### 7.2 Railway PostgreSQL Backups

- Automatic daily backups on Railway
- Located in project settings
- Can download and restore via Railway Dashboard

---

## 8. CI/CD Pipeline

### 8.1 GitHub Actions Setup

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Railway

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: 18
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run tests
        run: npm run test
      
      - name: Run linter
        run: npm run lint

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Deploy to Railway
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
        run: |
          npm install -g @railway/cli
          railway up
```

### 8.2 Get Railway Token

```bash
# In Railway Dashboard:
# Account Settings → API Tokens → Create Token
# Add to GitHub Secrets as RAILWAY_TOKEN
```

---

## 9. Security Checklist

- [ ] All secrets in `.env` (not committed to git)
- [ ] HTTPS/TLS enabled for all domains
- [ ] CORS configured for frontend URL only
- [ ] Database backups automated
- [ ] Rate limiting enabled
- [ ] SQL injection prevention (using ORM)
- [ ] XSS protection enabled (Helmet)
- [ ] CSRF tokens for state-changing operations
- [ ] Audit logging enabled
- [ ] Regular security updates

---

## 10. Troubleshooting

### Backend Won't Start

```bash
# Check logs
npm run dev

# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Check database connection
psql -U sentinelx -h localhost -d sentinelx

# Reset database (careful!)
npx prisma migrate reset
```

### Database Connection Issues

```bash
# Verify PostgreSQL is running
docker ps | grep postgres

# Check connection string
echo $DATABASE_URL

# Test connection
psql $DATABASE_URL
```

### Frontend Can't Connect to API

```bash
# Check API URL in .env.local
VITE_API_URL=http://localhost:3001/api/v1

# Verify backend is running
curl http://localhost:3001/health
```

### Railway Deployment Failed

1. Check Railway logs: `railway logs`
2. Verify environment variables are set
3. Check GitHub Actions workflow status
4. Ensure database is connected
5. Review recent commits for breaking changes

---

## 11. Monitoring & Alerts

### 11.1 Set Up Alerts

- **Railway Dashboard**: Project Settings → Alerts
- Set email alerts for:
  - Failed deployments
  - High CPU/memory usage
  - Crashes

### 11.2 Application Monitoring

- **Error Tracking**: Check logs for errors
- **Performance**: Monitor response times
- **Database**: Check slow queries

---

## 12. Scaling Considerations

### 12.1 Horizontal Scaling

- Railway auto-scales backend if resource limits exceeded
- Use read replicas for database scaling
- Redis cluster for distributed caching

### 12.2 Performance Optimization

```bash
# Enable production optimizations
NODE_ENV=production
npm run build

# Minimize bundle size
npm run analyze

# Database query optimization
EXPLAIN ANALYZE SELECT ...;
```

---

*Last Updated: May 11, 2024*
