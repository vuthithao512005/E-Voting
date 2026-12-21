import assert from "node:assert/strict";
import { test } from "node:test";
import {
  reconcilePendingAuditAnchors,
  type AuditReconciliationDependencies,
  type PendingAuditAnchor
} from "../src/modules/audit/audit-reconciliation.worker.js";
import type { AuditReadConfig } from "../src/modules/audit/audit-publisher.js";

const config: AuditReadConfig = {
  rpcUrl: "https://rpc.example.test",
  chainId: 11155111,
  contractAddress: "0x1111111111111111111111111111111111111111",
  contractCodeHash: "0x" + "22".repeat(32),
  confirmations: 2
};

function makeAnchor(overrides: Partial<PendingAuditAnchor> = {}): PendingAuditAnchor {
  return {
    id: "anchor-1",
    status: "PENDING",
    electionRef: "0x" + "33".repeat(32),
    commitment: "0x" + "44".repeat(32),
    chainId: 11155111n,
    contractAddress: config.contractAddress,
    contractCodeHash: config.contractCodeHash,
    transactionHash: "0x" + "55".repeat(32),
    blockNumber: null,
    blockHash: null,
    confirmedAt: null,
    errorMessage: null,
    ...overrides
  };
}

function dependencies(anchor: PendingAuditAnchor, result: {
  status: "PENDING" | "CONFIRMED" | "FAILED";
  blockNumber: number | null;
  blockHash: string | null;
  confirmations: number;
  onChainCommitment: string;
  reason?: string;
}): { deps: AuditReconciliationDependencies; updates: Array<{ id: string; data: any }>; retryUpdates: Array<{ id: string; errorMessage: string }>; logs: string[] } {
  const updates: Array<{ id: string; data: any }> = [];
  const retryUpdates: Array<{ id: string; errorMessage: string }> = [];
  const logs: string[] = [];
  return {
    updates,
    retryUpdates,
    logs,
    deps: {
      findPending: async () => [anchor],
      update: async (id, data) => { updates.push({ id, data }); },
      markRetry: async (id, errorMessage) => { retryUpdates.push({ id, errorMessage }); },
      reconcile: async () => result,
      log: message => logs.push(message)
    }
  };
}

test("worker marks an anchor CONFIRMED only after the reconciler confirms it", async () => {
  const anchor = makeAnchor();
  const fixture = dependencies(anchor, {
    status: "CONFIRMED",
    blockNumber: 120,
    blockHash: "0x" + "66".repeat(32),
    confirmations: 2,
    onChainCommitment: anchor.commitment
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps, 10);
  assert.deepEqual(summary, { checked: 1, confirmed: 1, failed: 0, pending: 0, skipped: 0 });
  assert.equal(fixture.updates[0].data.status, "CONFIRMED");
  assert.equal(fixture.updates[0].data.blockNumber, 120n);
  assert.equal(fixture.updates[0].data.blockHash, "0x" + "66".repeat(32));
  assert.ok(fixture.updates[0].data.confirmedAt instanceof Date);
});

test("worker records FAILED when the transaction or commitment is invalid", async () => {
  const anchor = makeAnchor();
  const fixture = dependencies(anchor, {
    status: "FAILED",
    blockNumber: 121,
    blockHash: "0x" + "77".repeat(32),
    confirmations: 0,
    onChainCommitment: "0x" + "99".repeat(32),
    reason: "AUDIT_COMMITMENT_CONFLICT"
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.failed, 1);
  assert.equal(fixture.updates[0].data.status, "FAILED");
  assert.equal(fixture.updates[0].data.errorMessage, "AUDIT_COMMITMENT_CONFLICT");
});

test("worker keeps an unconfirmed transaction PENDING", async () => {
  const anchor = makeAnchor();
  const fixture = dependencies(anchor, {
    status: "PENDING",
    blockNumber: null,
    blockHash: null,
    confirmations: 0,
    onChainCommitment: "0x" + "00".repeat(32)
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.pending, 1);
  assert.equal(fixture.updates[0].data.status, "PENDING");
  assert.equal(fixture.updates[0].data.blockNumber, null);
  assert.equal(fixture.updates[0].data.blockHash, null);
});

test("worker skips records pinned to a different chain or contract", async () => {
  const anchor = makeAnchor({ chainId: 1n });
  const fixture = dependencies(anchor, {
    status: "CONFIRMED",
    blockNumber: 120,
    blockHash: "0x" + "66".repeat(32),
    confirmations: 2,
    onChainCommitment: anchor.commitment
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.skipped, 1);
  assert.equal(fixture.updates.length, 0);
  assert.equal(fixture.logs.length, 1);
});


test("worker downgrades a previously confirmed anchor when its receipt disappears after a reorg", async () => {
  const anchor = makeAnchor({
    status: "CONFIRMED",
    blockNumber: 120n,
    blockHash: "0x" + "66".repeat(32),
    confirmedAt: new Date("2026-12-21T10:00:00.000Z")
  });
  const fixture = dependencies(anchor, {
    status: "PENDING",
    blockNumber: null,
    blockHash: null,
    confirmations: 0,
    onChainCommitment: "0x" + "00".repeat(32)
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.pending, 1);
  assert.equal(fixture.updates[0].data.status, "PENDING");
  assert.equal(fixture.updates[0].data.blockNumber, null);
  assert.equal(fixture.updates[0].data.blockHash, null);
  assert.equal(fixture.updates[0].data.confirmedAt, null);
});

test("worker refreshes the canonical block hash after a transaction is re-included", async () => {
  const anchor = makeAnchor({
    status: "CONFIRMED",
    blockNumber: 120n,
    blockHash: "0x" + "66".repeat(32),
    confirmedAt: new Date("2026-12-21T10:00:00.000Z")
  });
  const fixture = dependencies(anchor, {
    status: "CONFIRMED",
    blockNumber: 124,
    blockHash: "0x" + "88".repeat(32),
    confirmations: 3,
    onChainCommitment: anchor.commitment
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.confirmed, 1);
  assert.equal(fixture.updates[0].data.blockNumber, 124n);
  assert.equal(fixture.updates[0].data.blockHash, "0x" + "88".repeat(32));
  assert.notEqual(fixture.updates[0].data.confirmedAt.toISOString(), anchor.confirmedAt?.toISOString());
});


test("worker preserves anchor status and rotates transient RPC failures for retry", async () => {
  const anchor = makeAnchor({
    status: "CONFIRMED",
    blockNumber: 120n,
    blockHash: "0x" + "66".repeat(32),
    confirmedAt: new Date("2026-12-21T10:00:00.000Z")
  });
  const fixture = dependencies(anchor, {
    status: "CONFIRMED",
    blockNumber: 120,
    blockHash: "0x" + "66".repeat(32),
    confirmations: 2,
    onChainCommitment: anchor.commitment
  });
  fixture.deps.reconcile = async () => {
    throw new Error("RPC request timed out");
  };

  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.deepEqual(summary, { checked: 1, confirmed: 0, failed: 0, pending: 0, skipped: 1 });
  assert.equal(fixture.updates.length, 0);
  assert.equal(fixture.retryUpdates.length, 1);
  assert.equal(fixture.retryUpdates[0].id, anchor.id);
  assert.match(fixture.retryUpdates[0].errorMessage, /^AUDIT_RECONCILIATION_RETRY: RPC request timed out$/);
  assert.equal(anchor.status, "CONFIRMED");
  assert.equal(fixture.logs.length, 1);
});
