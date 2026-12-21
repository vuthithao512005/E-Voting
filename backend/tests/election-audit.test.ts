import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canonicalJson,
  createAuditCommitment,
  decryptVerificationPayload,
  encryptVerificationPayload,
  verifyAuditCommitment
} from "../src/modules/audit/audit-commitment.js";

const key = "11".repeat(32);
const salt = `0x${"22".repeat(32)}`;
const snapshot = {
  version: 1,
  electionRef: `0x${"33".repeat(32)}`,
  summary: { totalVotes: 12, eligibleCount: 20 },
  candidates: [{ candidateRef: "abc", votes: 7 }, { candidateRef: "def", votes: 5 }]
};

test("canonical JSON sorts object keys recursively but preserves array order", () => {
  assert.equal(canonicalJson({ z: 1, a: { y: 2, b: 3 } }), '{"a":{"b":3,"y":2},"z":1}');
  assert.notEqual(canonicalJson([{ a: 1 }, { a: 2 }]), canonicalJson([{ a: 2 }, { a: 1 }]));
});

test("audit commitment is deterministic for the same snapshot and salt", () => {
  assert.equal(createAuditCommitment(snapshot, salt), createAuditCommitment({ ...snapshot }, salt));
});

test("audit commitment changes when snapshot or salt changes", () => {
  const first = createAuditCommitment(snapshot, salt);
  assert.notEqual(first, createAuditCommitment({ ...snapshot, version: 2 }, salt));
  assert.notEqual(first, createAuditCommitment(snapshot, `0x${"44".repeat(32)}`));
});

test("encrypted verification payload round-trips without exposing the salt", () => {
  const payload = { snapshot, salt };
  const encrypted = encryptVerificationPayload(payload, key);
  assert.equal(encrypted.includes(salt), false);
  assert.deepEqual(decryptVerificationPayload(encrypted, key), payload);
  assert.equal(verifyAuditCommitment(decryptVerificationPayload(encrypted, key), createAuditCommitment(snapshot, salt)), true);
});

test("encrypted verification payload rejects tampering and a wrong key", () => {
  const encrypted = encryptVerificationPayload({ snapshot, salt }, key);
  const parts = encrypted.split(".");
  parts[2] = `${parts[2][0] === "A" ? "B" : "A"}${parts[2].slice(1)}`;
  assert.throws(() => decryptVerificationPayload(parts.join("."), key));
  assert.throws(() => decryptVerificationPayload(encrypted, "55".repeat(32)));
});

test("audit commitment rejects malformed salt and non-finite snapshot numbers", () => {
  assert.throws(() => createAuditCommitment(snapshot, "0x1234"));
  assert.throws(() => canonicalJson({ invalid: Number.NaN }));
});


test("audit verification returns false when the expected commitment differs", () => {
  const payload = { snapshot, salt };
  assert.equal(verifyAuditCommitment(payload, `0x${"99".repeat(32)}`), false);
});
