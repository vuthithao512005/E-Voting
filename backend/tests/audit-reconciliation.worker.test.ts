import assert from "node:assert/strict";
import { test } from "node:test";
import { processPendingAuditAnchors, type PendingAuditRecord, type ReconciliationResult } from "../src/modules/audit/audit-reconciliation.worker.js";

const record = (id: string): PendingAuditRecord => ({
  id,
  electionRef: "0x" + "11".repeat(32),
  commitment: "0x" + "22".repeat(32),
  transactionHash: "0x" + "33".repeat(32),
  chainId: 31337n,
  contractAddress: "0x" + "44".repeat(20),
  contractCodeHash: "0x" + "55".repeat(32)
});

const result = (status: ReconciliationResult["status"]): ReconciliationResult => ({
  status,
  blockNumber: status === "PENDING" ? null : 12,
  confirmations: status === "CONFIRMED" ? 2 : 0,
  onChainCommitment: "0x" + "22".repeat(32)
});

test("worker reconciles pending anchors and persists each resulting state", async () => {
  const updates: string[] = [];
  const summary = await processPendingAuditAnchors({
    findPending: async limit => {
      assert.equal(limit, 20);
      return [record("confirmed"), record("still-pending"), record("failed")];
    },
    reconcile: async item => result(item.id === "confirmed" ? "CONFIRMED" : item.id === "failed" ? "FAILED" : "PENDING"),
    update: async (item, value) => updates.push(item.id + ":" + value.status)
  });
  assert.deepEqual(summary, { checked: 3, confirmed: 1, failed: 1, pending: 1, errors: 0 });
  assert.deepEqual(updates, ["confirmed:CONFIRMED", "still-pending:PENDING", "failed:FAILED"]);
});

test("worker continues processing when one RPC reconciliation throws", async () => {
  const updates: string[] = [];
  const errors: string[] = [];
  const summary = await processPendingAuditAnchors({
    findPending: async () => [record("rpc-error"), record("healthy")],
    reconcile: async item => {
      if (item.id === "rpc-error") throw new Error("RPC timeout");
      return result("CONFIRMED");
    },
    update: async item => { updates.push(item.id); },
    onError: item => { errors.push(item.id); }
  });
  assert.deepEqual(summary, { checked: 2, confirmed: 1, failed: 0, pending: 0, errors: 1 });
  assert.deepEqual(updates, ["healthy"]);
  assert.deepEqual(errors, ["rpc-error"]);
});
