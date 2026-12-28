import type { Request, Response, NextFunction } from "express";
import { createHash } from "node:crypto";

type RateLimitOptions = {
  windowMs: number;
  maxRequests: number;
  now?: () => number;
  maxTrackedClients?: number;
  keyGenerator?: (req: Request) => string;
};

/**
 * Small process-local limiter for sensitive endpoints such as login.
 * Do not treat it as a replacement for a shared Redis/API-gateway limiter
 * when the application runs on multiple instances.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const now = options.now ?? Date.now;
  const maxTrackedClients = options.maxTrackedClients ?? 10_000;
  const attempts = new Map<string, { count: number; resetAt: number }>();

  if (!Number.isSafeInteger(options.windowMs) || options.windowMs < 1) {
    throw new Error("windowMs must be a positive safe integer.");
  }
  if (!Number.isSafeInteger(options.maxRequests) || options.maxRequests < 1) {
    throw new Error("maxRequests must be a positive safe integer.");
  }
  if (!Number.isSafeInteger(maxTrackedClients) || maxTrackedClients < 1) {
    throw new Error("maxTrackedClients must be a positive safe integer.");
  }

  return function rateLimit(req: Request, res: Response, next: NextFunction) {
    const currentTime = now();
    const clientKey = options.keyGenerator
      ? options.keyGenerator(req)
      : req.ip || req.socket.remoteAddress || "unknown";
    let record = attempts.get(clientKey);

    if (!record || record.resetAt <= currentTime) {
      if (!record && attempts.size >= maxTrackedClients) {
        for (const [key, value] of attempts) {
          if (value.resetAt <= currentTime) attempts.delete(key);
        }

        // Never evict an active client's counter to make room for a new IP:
        // that would let an attacker reset limits by rotating source addresses.
        if (attempts.size >= maxTrackedClients) {
          const earliestResetAt = Math.min(...Array.from(attempts.values(), value => value.resetAt));
          const retryAfterSeconds = Math.max(1, Math.ceil((earliestResetAt - currentTime) / 1000));
          res.setHeader("Retry-After", String(retryAfterSeconds));
          return res.status(503).json({
            message: "Hệ thống đang quá tải. Vui lòng thử lại sau."
          });
        }
      }

      record = { count: 0, resetAt: currentTime + options.windowMs };
      attempts.set(clientKey, record);
    }

    if (record.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - currentTime) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        message: "Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau."
      });
    }

    record.count += 1;
    return next();
  };
}

const loginWindowMs = 15 * 60 * 1000;

const loginIpRateLimit = process.env.NODE_ENV === "production" ? 10 : 20;

// Giữ nguyên 10 lần/IP ở production; môi trường local/test cho phép 20 lần
// để mô phỏng nhiều tài khoản sinh viên mà không phải tắt rate limit.
const loginIpRateLimiter = createRateLimiter({
  windowMs: loginWindowMs,
  maxRequests: loginIpRateLimit
});

const loginAccountRateLimiter = createRateLimiter({
  windowMs: loginWindowMs,
  maxRequests: 30,
  keyGenerator: req => {
    const studentCode = typeof req.body?.studentCode === "string"
      ? req.body.studentCode.trim().toLowerCase()
      : "";
    const identity = studentCode || (req.ip || req.socket.remoteAddress || "unknown");
    const digest = createHash("sha256").update(identity).digest("hex");
    return `login-account:${digest}`;
  }
});

/**
 * Apply both per-IP and per-account limits. Hashing the normalized student
 * code keeps the in-memory tracking key from retaining the raw identifier.
 */
export function loginRateLimiter(req: Request, res: Response, next: NextFunction) {
  return loginIpRateLimiter(req, res, error => {
    if (error) return next(error);
    return loginAccountRateLimiter(req, res, next);
  });
}
