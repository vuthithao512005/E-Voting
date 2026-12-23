import assert from "node:assert/strict";
import { test } from "node:test";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { authenticate, requireAdmin } from "../src/middleware/auth.middleware.js";

type MockResponse = {
  statusCode: number;
  body: unknown;
  status(code: number): MockResponse;
  json(value: unknown): MockResponse;
  setHeader(name: string, value: string): MockResponse;
};

function createResponse(): MockResponse {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
    setHeader() {
      return this;
    }
  };
}

function createRequest(authorization?: string): Request {
  return {
    headers: authorization ? { authorization } : {}
  } as Request;
}

function createNext() {
  let called = false;
  const next: NextFunction = () => {
    called = true;
  };
  return { next, wasCalled: () => called };
}

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error("JWT_SECRET must be set to at least 32 characters for auth tests.");
}

test("authenticate rejects requests without a Bearer token", () => {
  const request = createRequest();
  const response = createResponse();
  const next = createNext();

  authenticate(request, response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, { message: "Vui long dang nhap." });
  assert.equal(next.wasCalled(), false);
});

test("authenticate rejects malformed tokens", () => {
  const request = createRequest("Bearer not-a-jwt");
  const response = createResponse();
  const next = createNext();

  authenticate(request, response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, {
    message: "Token khong hop le hoac da het han."
  });
  assert.equal(next.wasCalled(), false);
});

test("authenticate rejects expired tokens", () => {
  const token = jwt.sign(
    { studentCode: "SV001", role: "STUDENT" },
    secret,
    { subject: "student-1", expiresIn: -1 }
  );
  const request = createRequest(`Bearer ${token}`);
  const response = createResponse();
  const next = createNext();

  authenticate(request, response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.deepEqual(response.body, {
    message: "Token khong hop le hoac da het han."
  });
  assert.equal(next.wasCalled(), false);
});

test("authenticate attaches the verified student identity", () => {
  const token = jwt.sign(
    { studentCode: "SV001", role: "STUDENT" },
    secret,
    { subject: "student-1", expiresIn: "5m" }
  );
  const request = createRequest(`Bearer ${token}`);
  const response = createResponse();
  const next = createNext();

  authenticate(request, response as unknown as Response, next.next);

  assert.deepEqual(request.user, {
    id: "student-1",
    studentCode: "SV001",
    role: "STUDENT"
  });
  assert.equal(next.wasCalled(), true);
});

test("requireAdmin rejects a student account", () => {
  const request = { user: { id: "student-1", studentCode: "SV001", role: "STUDENT" } } as Request;
  const response = createResponse();
  const next = createNext();

  requireAdmin(request, response as unknown as Response, next.next);

  assert.equal(response.statusCode, 403);
  assert.deepEqual(response.body, {
    message: "Ban khong co quyen thuc hien thao tac nay."
  });
  assert.equal(next.wasCalled(), false);
});

test("requireAdmin allows an administrator account", () => {
  const request = { user: { id: "admin-1", studentCode: "ADMIN", role: "ADMIN" } } as Request;
  const response = createResponse();
  const next = createNext();

  requireAdmin(request, response as unknown as Response, next.next);

  assert.equal(response.statusCode, 200);
  assert.equal(next.wasCalled(), true);
});


test("authenticate rejects a correctly signed token without an expiration claim", () => {
  const token = jwt.sign(
    { studentCode: "SV001", role: "STUDENT" },
    secret,
    { subject: "student-1" }
  );
  const response = createResponse();
  const next = createNext();

  authenticate(createRequest(`Bearer ${token}`), response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("authenticate rejects a correctly signed token with an unsupported role", () => {
  const token = jwt.sign(
    { studentCode: "SV001", role: "SUPER_ADMIN" },
    secret,
    { subject: "student-1", expiresIn: "5m" }
  );
  const response = createResponse();
  const next = createNext();

  authenticate(createRequest(`Bearer ${token}`), response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("authenticate rejects a correctly signed token without a subject", () => {
  const token = jwt.sign(
    { studentCode: "SV001", role: "STUDENT" },
    secret,
    { expiresIn: "5m" }
  );
  const response = createResponse();
  const next = createNext();

  authenticate(createRequest(`Bearer ${token}`), response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});

test("authenticate rejects a correctly signed token with an empty student code", () => {
  const token = jwt.sign(
    { studentCode: "  ", role: "STUDENT" },
    secret,
    { subject: "student-1", expiresIn: "5m" }
  );
  const response = createResponse();
  const next = createNext();

  authenticate(createRequest(`Bearer ${token}`), response as unknown as Response, next.next);

  assert.equal(response.statusCode, 401);
  assert.equal(next.wasCalled(), false);
});
