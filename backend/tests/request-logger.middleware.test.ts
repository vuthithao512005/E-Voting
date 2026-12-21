import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { afterEach, test } from "node:test";
import type { NextFunction, Request, Response } from "express";
import { createRequestLogger } from "../src/middleware/request-logger.middleware.js";
import type { RequestLogEntry } from "../src/modules/system/system-logger.js";

class MockResponse extends EventEmitter {
  statusCode = 200;
  headers = new Map<string, string>();
  setHeader(name: string, value: string) { this.headers.set(name.toLowerCase(), String(value)); return this; }
}

const originalConsoleError = console.error;
afterEach(() => { console.error = originalConsoleError; });

test("request logger sets a request ID and writes a log after response finishes", async () => {
  let captured: RequestLogEntry | undefined;
  const logger = createRequestLogger(async entry => { captured = entry; });
  const response = new MockResponse();
  let nextCalled = false;
  logger(
    { method: "POST", path: "/api/students", } as Request,
    response as unknown as Response,
    (() => { nextCalled = true; }) as NextFunction
  );

  const requestId = response.headers.get("x-request-id");
  assert.ok(requestId);
  assert.equal(nextCalled, true);
  assert.equal(captured, undefined);

  response.statusCode = 201;
  response.emit("finish");
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(captured?.requestId, requestId);
  assert.equal(captured?.method, "POST");
  assert.equal(captured?.path, "/api/students");
  assert.equal(captured?.statusCode, 201);
  assert.ok(typeof captured?.durationMs === "number" && captured.durationMs >= 0);
});

test("request logger does not break the response when log writing fails", async () => {
  const errors: unknown[][] = [];
  console.error = (...args: unknown[]) => { errors.push(args); };
  const logger = createRequestLogger(async () => { throw new Error("disk unavailable"); });
  const response = new MockResponse();

  logger(
    { method: "GET", path: "/api/health" } as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );
  response.emit("finish");
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(errors.length, 1);
  assert.match(String(errors[0][0]), /Khong the ghi request log/);
});
