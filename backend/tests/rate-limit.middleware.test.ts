import assert from "node:assert/strict";
import { test } from "node:test";
import type { NextFunction, Request, Response } from "express";
import { createRateLimiter, loginRateLimiter } from "../src/middleware/rate-limit.middleware.js";

function invoke(middleware: (req: Request, res: Response, next: NextFunction) => unknown, ip: string, body: unknown = {}) {
  const headers = new Map<string, string>();
  let statusCode = 200;
  let responseBody: unknown;
  let nextCalled = false;

  const req = { ip, body, socket: { remoteAddress: ip } } as unknown as Request;
  const res = {
    setHeader(name: string, value: string) {
      headers.set(name.toLowerCase(), value);
      return this;
    },
    status(value: number) {
      statusCode = value;
      return this;
    },
    json(value: unknown) {
      responseBody = value;
      return this;
    }
  } as unknown as Response;
  const next: NextFunction = () => { nextCalled = true; };

  middleware(req, res, next);
  return { headers, statusCode, body: responseBody, nextCalled };
}

test("rate limiter allows requests up to the configured limit", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 2, now: () => 1_000 });

  assert.equal(invoke(limiter, "192.0.2.10").nextCalled, true);
  assert.equal(invoke(limiter, "192.0.2.10").nextCalled, true);
  const blocked = invoke(limiter, "192.0.2.10");

  assert.equal(blocked.nextCalled, false);
  assert.equal(blocked.statusCode, 429);
  assert.equal(blocked.headers.get("retry-after"), "60");
  assert.deepEqual(blocked.body, {
    message: "Bạn đã đăng nhập quá nhiều lần. Vui lòng thử lại sau."
  });
});

test("rate limiter tracks clients independently", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, maxRequests: 1, now: () => 1_000 });

  assert.equal(invoke(limiter, "192.0.2.11").nextCalled, true);
  assert.equal(invoke(limiter, "192.0.2.12").nextCalled, true);
  assert.equal(invoke(limiter, "192.0.2.11").statusCode, 429);
});

test("rate limiter resets a client's counter after the time window", () => {
  let currentTime = 1_000;
  const limiter = createRateLimiter({
    windowMs: 1_000,
    maxRequests: 1,
    now: () => currentTime
  });

  assert.equal(invoke(limiter, "192.0.2.13").nextCalled, true);
  assert.equal(invoke(limiter, "192.0.2.13").statusCode, 429);

  currentTime = 2_001;
  assert.equal(invoke(limiter, "192.0.2.13").nextCalled, true);
});

test("rate limiter rejects invalid configuration", () => {
  assert.throws(() => createRateLimiter({ windowMs: 0, maxRequests: 1 }));
  assert.throws(() => createRateLimiter({ windowMs: 1_000, maxRequests: 0 }));
});


test("rate limiter does not evict active clients when the tracking capacity is full", () => {
  const limiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 1,
    maxTrackedClients: 1,
    now: () => 1_000
  });

  assert.equal(invoke(limiter, "192.0.2.20").nextCalled, true);

  const capacityBlocked = invoke(limiter, "192.0.2.21");
  assert.equal(capacityBlocked.statusCode, 503);
  assert.equal(capacityBlocked.headers.get("retry-after"), "60");

  // The first client's counter remains intact instead of being evicted.
  assert.equal(invoke(limiter, "192.0.2.20").statusCode, 429);
});

test("rate limiter rejects an invalid client tracking capacity", () => {
  assert.throws(() => createRateLimiter({
    windowMs: 1_000,
    maxRequests: 1,
    maxTrackedClients: 0
  }));
});


test("account key limits attempts across different source IPs", () => {
  const limiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 3,
    now: () => 1_000,
    keyGenerator: req => {
      const code = typeof req.body?.studentCode === "string"
        ? req.body.studentCode.trim().toLowerCase()
        : "";
      return `account:${code}`;
    }
  });

  assert.equal(invoke(limiter, "192.0.2.30", { studentCode: "SV001" }).nextCalled, true);
  assert.equal(invoke(limiter, "192.0.2.31", { studentCode: " sv001 " }).nextCalled, true);
  assert.equal(invoke(limiter, "192.0.2.32", { studentCode: "Sv001" }).nextCalled, true);

  const blocked = invoke(limiter, "192.0.2.33", { studentCode: "SV001" });
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);

  // A different account has an independent counter.
  assert.equal(invoke(limiter, "192.0.2.33", { studentCode: "SV002" }).nextCalled, true);
});


test("real login limiter blocks repeated attempts for one account across many IPs", () => {
  const accountCode = `SV-ACCOUNT-THROTTLE-${Date.now()}-${Math.random()}`;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const result = invoke(loginRateLimiter, `198.51.100.${attempt + 1}`, {
      studentCode: accountCode
    });
    assert.equal(result.nextCalled, true);
  }

  const blocked = invoke(loginRateLimiter, "203.0.113.200", {
    studentCode: accountCode
  });
  assert.equal(blocked.nextCalled, false);
  assert.equal(blocked.statusCode, 429);
  assert.ok(Number(blocked.headers.get("retry-after")) > 0);
});
