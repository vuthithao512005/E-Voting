import type { Request, Response, NextFunction } from "express";

type RateLimitOptions = {
  windowMs: number;
  maxRequests: number;
  now?: () => number;
  maxTrackedClients?: number;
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

  return function rateLimit(req: Request, res: Response, next: NextFunction) {
    const currentTime = now();
    const clientKey = req.ip || req.socket.remoteAddress || "unknown";
    let record = attempts.get(clientKey);

    if (!record || record.resetAt <= currentTime) {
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

    if (attempts.size > maxTrackedClients) {
      for (const [key, value] of attempts) {
        if (value.resetAt <= currentTime) attempts.delete(key);
      }
      while (attempts.size > maxTrackedClients) {
        const oldestKey = attempts.keys().next().value;
        if (oldestKey === undefined) break;
        attempts.delete(oldestKey);
      }
    }

    return next();
  };
}

export const loginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10
});
