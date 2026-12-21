import type { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";
import { createRequestLogEntry, writeRequestLog, type RequestLogEntry } from "../modules/system/system-logger.js";

type RequestLogWriter = (entry: RequestLogEntry) => Promise<void>;

export function createRequestLogger(writeLog: RequestLogWriter = writeRequestLog) {
  return function requestLogger(req: Request, res: Response, next: NextFunction) {
    const requestId = randomUUID();
    const startedAt = process.hrtime.bigint();
    res.setHeader("X-Request-Id", requestId);
    res.on("finish", () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      const entry = createRequestLogEntry({
        requestId,
        method: req.method,
        path: req.path,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100
      });
      void writeLog(entry).catch(error => console.error("Khong the ghi request log:", error));
    });
    next();
  };
}

export const requestLogger = createRequestLogger();
