import type { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";
import { createRequestLogEntry, writeRequestLog } from "../modules/system/system-logger.js";

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const requestId = randomUUID();
  const startedAt = process.hrtime.bigint();
  res.setHeader("X-Request-Id", requestId);
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const entry = createRequestLogEntry({ requestId, method: req.method, path: req.path, statusCode: res.statusCode, durationMs: Math.round(durationMs * 100) / 100 });
    void writeRequestLog(entry).catch(error => console.error("Khong the ghi request log:", error));
  });
  next();
}