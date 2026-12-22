import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { errorHandler, notFound } from "../src/middleware/error.middleware.js";

type MockResponse = {
  statusCode: number;
  body: unknown;
  headersSent: boolean;
  status(code: number): MockResponse;
  json(value: unknown): MockResponse;
};

function createResponse(): MockResponse {
  return {
    statusCode: 200,
    body: undefined,
    headersSent: false,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    }
  };
}

const originalNodeEnv = process.env.NODE_ENV;
const originalConsoleError = console.error;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
  console.error = originalConsoleError;
});

test("notFound returns 404 and the requested path", () => {
  const response = createResponse();
  const request = { originalUrl: "/api/unknown?x=1" } as Request;

  notFound(request, response as unknown as Response);

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, {
    message: "Khong tim thay API.",
    path: "/api/unknown?x=1"
  });
});

test("errorHandler returns a generic 500 response in production", () => {
  process.env.NODE_ENV = "production";
  console.error = () => undefined;
  const response = createResponse();

  errorHandler(
    new Error("database password must not be exposed"),
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, { message: "Da xay ra loi may chu." });
});

test("errorHandler includes diagnostic detail outside production", () => {
  process.env.NODE_ENV = "test";
  console.error = () => undefined;
  const response = createResponse();

  errorHandler(
    new Error("validation failed"),
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );

  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    message: "Da xay ra loi may chu.",
    detail: "validation failed"
  });
});

test("errorHandler delegates when response headers have already been sent", () => {
  console.error = () => undefined;
  const response = createResponse();
  response.headersSent = true;
  let forwardedError: unknown;
  const next: NextFunction = (error?: unknown) => {
    forwardedError = error;
  };
  const error = new Error("stream failed");

  errorHandler(error, {} as Request, response as unknown as Response, next);

  assert.equal(forwardedError, error);
  assert.equal(response.body, undefined);
});

test("errorHandler returns 400 with field details for invalid request data", () => {
  console.error = () => undefined;
  const response = createResponse();
  let validationError: unknown;

  try {
    z.object({ name: z.string() }).parse({ name: 123 });
  } catch (error) {
    validationError = error;
  }

  errorHandler(
    validationError,
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );

  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, {
    message: "Du lieu gui len khong hop le.",
    errors: [
      {
        field: "name",
        message: "Invalid input: expected string, received number"
      }
    ]
  });
});

test("errorHandler maps Prisma unique constraint errors to 409", () => {
  console.error = () => undefined;
  const response = createResponse();

  errorHandler(
    { code: "P2002" },
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );

  assert.equal(response.statusCode, 409);
  assert.deepEqual(response.body, { message: "Du lieu da ton tai." });
});

test("errorHandler maps missing Prisma records to 404", () => {
  console.error = () => undefined;
  const response = createResponse();

  errorHandler(
    { code: "P2025" },
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );

  assert.equal(response.statusCode, 404);
  assert.deepEqual(response.body, { message: "Khong tim thay du lieu." });
});

test("errorHandler maps invalid Prisma relations to 409", () => {
  console.error = () => undefined;
  const response = createResponse();

  errorHandler(
    { code: "P2003" },
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );

  assert.equal(response.statusCode, 409);
  assert.deepEqual(response.body, {
    message: "Du lieu lien ket khong hop le."
  });
});


test("errorHandler maps oversized JSON payloads to HTTP 413 without exposing parser details", () => {
  console.error = () => undefined;
  const response = createResponse();
  errorHandler(
    { type: "entity.too.large", message: "body exceeded configured limit" },
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );
  assert.equal(response.statusCode, 413);
  assert.deepEqual(response.body, { message: "Dung luong request vuot qua gioi han 1 MB." });
});

test("errorHandler maps malformed JSON payloads to HTTP 400", () => {
  console.error = () => undefined;
  const response = createResponse();
  errorHandler(
    { type: "entity.parse.failed", message: "unexpected token at position 0" },
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );
  assert.equal(response.statusCode, 400);
  assert.deepEqual(response.body, { message: "Noi dung JSON khong hop le." });
});

test("errorHandler maps unsupported request encodings to HTTP 415", () => {
  console.error = () => undefined;
  const response = createResponse();
  errorHandler(
    { type: "encoding.unsupported", message: "unsupported encoding" },
    {} as Request,
    response as unknown as Response,
    (() => undefined) as NextFunction
  );
  assert.equal(response.statusCode, 415);
  assert.deepEqual(response.body, { message: "Ma hoa noi dung request khong duoc ho tro." });
});


test("errorHandler does not log rejected request body contents", () => {
  const originalWarn = console.warn;
  const originalError = console.error;
  const logged: unknown[] = [];
  console.warn = (...args: unknown[]) => { logged.push(args); };
  console.error = (...args: unknown[]) => { logged.push(args); };
  const response = createResponse();
  try {
    errorHandler(
      { type: "entity.parse.failed", body: "{\\"password\\":\\"do-not-log-this\\"}" },
      {} as Request,
      response as unknown as Response,
      (() => undefined) as NextFunction
    );
  } finally {
    console.warn = originalWarn;
    console.error = originalError;
  }
  assert.equal(response.statusCode, 400);
  assert.equal(JSON.stringify(logged).includes("do-not-log-this"), false);
});
