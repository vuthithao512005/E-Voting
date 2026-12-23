import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.routes.js";
import studentRoutes from "./routes/student.routes.js";
import classRoutes from "./routes/class.routes.js";
import electionRoutes from "./routes/election.routes.js";
import rulesRoutes from "./routes/rules.routes.js";
import { requestLogger } from "./middleware/request-logger.middleware.js";
import { securityHeaders } from "./middleware/security-headers.middleware.js";
import { errorHandler, notFound } from "./middleware/error.middleware.js";
import { prisma } from "./config/database.js";

const app = express();
// Chỉ tin cậy đúng số proxy do người vận hành cấu hình; mặc định không tin proxy.
app.set("trust proxy", env.TRUST_PROXY_HOPS);
app.use(securityHeaders);
app.use(cors({ origin: env.CORS_ORIGIN.split(",").map(value => value.trim()) }));
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

app.get("/api/health", async (_req, res) => {
  const databaseStartedAt = process.hrtime.bigint();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const databaseDurationMs = Number(process.hrtime.bigint() - databaseStartedAt) / 1_000_000;
    res.setHeader("Server-Timing", `database;dur=${databaseDurationMs.toFixed(2)}`);
    return res.json({ status: "ok", database: "ok", service: "E-Voting Backend", timestamp: new Date().toISOString() });
  } catch {
    const databaseDurationMs = Number(process.hrtime.bigint() - databaseStartedAt) / 1_000_000;
    res.setHeader("Server-Timing", `database;dur=${databaseDurationMs.toFixed(2)}`);
    return res.status(503).json({ status: "error", database: "error", service: "E-Voting Backend", timestamp: new Date().toISOString() });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/elections", electionRoutes);
app.use("/api/rules", rulesRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
