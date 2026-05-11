import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import swaggerUi from "swagger-ui-express";
import swaggerJSDoc from "swagger-jsdoc";
import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.routes.js";
import { incidentRouter } from "./routes/incident.routes.js";
import { evidenceRouter } from "./routes/evidence.routes.js";
import { aiRouter } from "./routes/ai.routes.js";
import { analyticsRouter } from "./routes/analytics.routes.js";
import { userRouter } from "./routes/user.routes.js";
import { auditRouter } from "./routes/audit.routes.js";
import { notificationRouter } from "./routes/notification.routes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { sanitizeInput } from "./middleware/sanitize.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(sanitizeInput);
  app.use(rateLimit({ windowMs: 60 * 1000, limit: 150, standardHeaders: true, legacyHeaders: false }));
  if (env.NODE_ENV !== "test") app.use(morgan("combined"));

  app.get("/health", (_req, res) => res.json({ status: "ok", service: "sentinelx-api", timestamp: new Date().toISOString() }));
  app.get("/api/csrf-token", (_req, res) => res.json({ success: true, data: { csrfToken: "jwt-bearer-double-submit-ready" } }));

  const swaggerSpec = swaggerJSDoc({
    definition: { openapi: "3.0.0", info: { title: "SentinelX API", version: "1.0.0" } },
    apis: []
  });
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

  app.use("/api/auth", authRouter);
  app.use("/api/users", userRouter);
  app.use("/api/incidents", incidentRouter);
  app.use("/api/evidence", evidenceRouter);
  app.use("/api/ai", aiRouter);
  app.use("/api/dashboard", analyticsRouter);
  app.use("/api/analytics", analyticsRouter);
  app.use("/api/audit", auditRouter);
  app.use("/api/notifications", notificationRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
