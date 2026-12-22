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
app.use(securityHeaders);
app.use(cors({ origin: env.CORS_ORIGIN.split(",").map(value => value.trim()) }));
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.json({ status: "ok", database: "ok", service: "E-Voting Backend", timestamp: new Date().toISOString() });
  } catch {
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