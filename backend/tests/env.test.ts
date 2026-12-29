import assert from "node:assert/strict";
import { test } from "node:test";
import { envSchema } from "../src/config/env.js";

const base = {
  NODE_ENV: "test",
  PORT: "3000",
  CORS_ORIGIN: "http://localhost:5173",
  DATABASE_URL: "postgresql://user:password@localhost:5432/evoting",
  JWT_SECRET: "test-secret-that-is-at-least-32-characters-long"
};

const completeAuditReader = {
  AUDIT_RPC_URL: "https://rpc.example.test",
  AUDIT_CHAIN_ID: "11155111",
  AUDIT_CONTRACT_ADDRESS: `0x${"1".repeat(40)}`,
  AUDIT_CONTRACT_CODE_HASH: `0x${"a".repeat(64)}`
};

test("envSchema accepts a valid development configuration without blockchain settings", () => {
  const parsed = envSchema.parse(base);
  assert.equal(parsed.PORT, 3000);
  assert.equal(parsed.TRUST_PROXY_HOPS, 0);
  assert.equal(parsed.CORS_ORIGIN, "http://localhost:5173");
  assert.equal(parsed.AUDIT_RPC_URL, undefined);
});

test("envSchema rejects a partially configured Audit Reader", () => {
  assert.throws(() => envSchema.parse({ ...base, AUDIT_RPC_URL: "https://rpc.example.test" }));
});

test("envSchema rejects an encryption key without a complete Audit Reader", () => {
  assert.throws(() => envSchema.parse({ ...base, AUDIT_ENCRYPTION_KEY: "a".repeat(64) }));
});

test("envSchema rejects a publisher key without the complete reader and encryption key", () => {
  assert.throws(() => envSchema.parse({
    ...base,
    AUDIT_PUBLISHER_PRIVATE_KEY: `0x${"b".repeat(64)}`
  }));
});

test("envSchema accepts a complete Audit Reader and Publisher configuration", () => {
  const parsed = envSchema.parse({
    ...base,
    ...completeAuditReader,
    AUDIT_PUBLISHER_PRIVATE_KEY: `0x${"b".repeat(64)}`,
    AUDIT_ENCRYPTION_KEY: "c".repeat(64)
  });
  assert.equal(parsed.AUDIT_CHAIN_ID, 11155111);
  assert.equal(parsed.AUDIT_PUBLISHER_PRIVATE_KEY, `0x${"b".repeat(64)}`);
});

test("envSchema rejects wildcard and malformed CORS origins", () => {
  assert.throws(() => envSchema.parse({ ...base, CORS_ORIGIN: "*" }));
  assert.throws(() => envSchema.parse({ ...base, CORS_ORIGIN: "https://example.test/path" }));
  assert.throws(() => envSchema.parse({ ...base, CORS_ORIGIN: "ftp://example.test" }));
});

test("envSchema requires HTTPS CORS origins in production", () => {
  assert.throws(() => envSchema.parse({
    ...base,
    NODE_ENV: "production",
    CORS_ORIGIN: "http://app.example.test"
  }));
  const parsed = envSchema.parse({
    ...base,
    NODE_ENV: "production",
    CORS_ORIGIN: "https://app.example.test"
  });
  assert.equal(parsed.CORS_ORIGIN, "https://app.example.test");
});

test("envSchema accepts an explicitly configured trusted proxy hop count", () => {
  assert.equal(envSchema.parse({ ...base, TRUST_PROXY_HOPS: "1" }).TRUST_PROXY_HOPS, 1);
  assert.equal(envSchema.parse({ ...base, TRUST_PROXY_HOPS: "0" }).TRUST_PROXY_HOPS, 0);
});

test("envSchema rejects invalid trusted proxy hop counts", () => {
  assert.throws(() => envSchema.parse({ ...base, TRUST_PROXY_HOPS: "-1" }));
  assert.throws(() => envSchema.parse({ ...base, TRUST_PROXY_HOPS: "11" }));
  assert.throws(() => envSchema.parse({ ...base, TRUST_PROXY_HOPS: "proxy" }));
});

test("envSchema rejects ports outside the TCP port range", () => {
  assert.throws(() => envSchema.parse({ ...base, PORT: "65536" }));
  assert.throws(() => envSchema.parse({ ...base, PORT: "0" }));
});

test("envSchema disables vote simulation by default and validates its allowlisted election", () => {
  const disabled = envSchema.parse(base);
  assert.equal(disabled.VOTE_SIMULATION_ENABLED, false);
  assert.equal(disabled.VOTE_SIMULATION_ELECTION_ID, undefined);

  const enabled = envSchema.parse({
    ...base,
    VOTE_SIMULATION_ENABLED: "true",
    VOTE_SIMULATION_ELECTION_ID: "a5220000-0000-4000-8000-000000000001"
  });
  assert.equal(enabled.VOTE_SIMULATION_ENABLED, true);
  assert.equal(enabled.VOTE_SIMULATION_ELECTION_ID, "a5220000-0000-4000-8000-000000000001");
});

test("envSchema rejects an invalid vote simulation election ID", () => {
  assert.throws(() => envSchema.parse({
    ...base,
    VOTE_SIMULATION_ENABLED: "true",
    VOTE_SIMULATION_ELECTION_ID: "not-a-uuid"
  }));
});
