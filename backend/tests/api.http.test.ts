import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createServer, type Server } from "node:http";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import { env } from "../src/config/env.js";

let server: Server;
let baseUrl: string;
let adminToken: string;
let studentToken: string;

before(async () => {
  adminToken = jwt.sign(
    { studentCode: "ADMIN001", role: "ADMIN" },
    env.JWT_SECRET,
    { subject: "00000000-0000-4000-8000-000000000001", expiresIn: "5m" }
  );
  studentToken = jwt.sign(
    { studentCode: "SV001", role: "STUDENT" },
    env.JWT_SECRET,
    { subject: "00000000-0000-4000-8000-000000000002", expiresIn: "5m" }
  );

  server = createServer(app);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not determine test server address.");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (!server) return;
  await new Promise<void>((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
  });
});

async function request(path: string, options: {
  method?: string;
  token?: string;
  body?: unknown;
} = {}) {
  const headers: Record<string, string> = {};
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers["content-type"] = "application/json";

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  });
  return {
    status: response.status,
    body: await response.json() as Record<string, unknown>
  };
}

test("login rejects a request with missing credentials before database access", async () => {
  const response = await request("/api/auth/login", {
    method: "POST",
    body: {}
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Du lieu dang nhap khong hop le.");
});


test("protected APIs reject correctly signed JWTs with missing expiration or invalid role", async () => {
  const noExpiry = jwt.sign(
    { studentCode: "SV-NO-EXP", role: "STUDENT" },
    env.JWT_SECRET,
    { subject: "00000000-0000-4000-8000-000000000099" }
  );
  const invalidRole = jwt.sign(
    { studentCode: "SV-INVALID-ROLE", role: "ROOT" },
    env.JWT_SECRET,
    { subject: "00000000-0000-4000-8000-000000000098", expiresIn: "5m" }
  );

  const noExpiryResponse = await request("/api/elections", { token: noExpiry });
  const invalidRoleResponse = await request("/api/elections", { token: invalidRole });

  assert.equal(noExpiryResponse.status, 401);
  assert.equal(invalidRoleResponse.status, 401);
});

test("protected APIs reject correctly signed JWTs without a subject", async () => {
  const token = jwt.sign(
    { studentCode: "SV-NO-SUBJECT", role: "STUDENT" },
    env.JWT_SECRET,
    { expiresIn: "5m" }
  );
  const response = await request("/api/elections", { token });
  assert.equal(response.status, 401);
});

test("student and class management APIs reject unauthenticated requests", async () => {
  const studentResponse = await request("/api/students");
  const classResponse = await request("/api/classes");

  assert.equal(studentResponse.status, 401);
  assert.equal(classResponse.status, 401);
});

test("rules API rejects unauthenticated requests", async () => {
  const response = await request("/api/rules");

  assert.equal(response.status, 401);
});

test("student role cannot access administrator student and class APIs", async () => {
  const studentResponse = await request("/api/students", { token: studentToken });
  const classResponse = await request("/api/classes", { token: studentToken });

  assert.equal(studentResponse.status, 403);
  assert.equal(classResponse.status, 403);
});

test("student voting history API rejects administrator access", async () => {
  const response = await request("/api/elections/my/participations", { token: adminToken });

  assert.equal(response.status, 403);
  assert.equal(response.body.message, "Chi sinh vien moi duoc xem lich su tham gia cua minh.");
});

test("administrator election creation rejects invalid input before database access", async () => {
  const response = await request("/api/elections", {
    method: "POST",
    token: adminToken,
    body: { title: "x" }
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Du lieu cuoc bau cu khong hop le.");
});

test("administrator rule creation rejects invalid input before database access", async () => {
  const response = await request("/api/rules", {
    method: "POST",
    token: adminToken,
    body: { code: "x" }
  });

  assert.equal(response.status, 400);
  assert.equal(response.body.message, "Thông tin luật không hợp lệ.");
});


test("API responses disable caching for health and authenticated-resource endpoints", async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.match(health.headers.get("cache-control") || "", /no-store/);
  assert.equal(health.headers.get("pragma"), "no-cache");
  assert.equal(health.headers.get("expires"), "0");

  const protectedResponse = await fetch(`${baseUrl}/api/students`, {
    headers: { authorization: `Bearer ${studentToken}` }
  });
  assert.equal(protectedResponse.status, 403);
  assert.match(protectedResponse.headers.get("cache-control") || "", /no-store/);
});


test("login route applies rate limiting before credential validation", async () => {
  const responses = [];
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({})
    });
    await response.arrayBuffer();
    responses.push({ status: response.status, retryAfter: response.headers.get("retry-after"), cacheControl: response.headers.get("cache-control") });
  }

  const limited = responses.filter(response => response.status === 429);
  assert.ok(limited.length > 0, "excess login requests must receive HTTP 429");
  assert.ok(limited.every(response => Number(response.retryAfter) > 0));
  assert.ok(limited.every(response => /no-store/i.test(response.cacheControl || "")));
});
