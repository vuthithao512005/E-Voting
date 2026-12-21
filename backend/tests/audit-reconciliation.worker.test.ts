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
    electionRef: "0x" + "33".repeat(32),
    commitment: "0x" + "44".repeat(32),
    chainId: 11155111n,
    contractAddress: config.contractAddress,
    contractCodeHash: config.contractCodeHash,
    transactionHash: "0x" + "55".repeat(32),
    blockNumber: null,
    confirmedAt: null,
    errorMessage: null,
    ...overrides
  };
}

function dependencies(anchor: PendingAuditAnchor, result: {
  status: "PENDING" | "CONFIRMED" | "FAILED";
  blockNumber: number | null;
  confirmations: number;
  onChainCommitment: string;
  reason?: string;
}): { deps: AuditReconciliationDependencies; updates: Array<{ id: string; data: any }>; logs: string[] } {
  const updates: Array<{ id: string; data: any }> = [];
  const logs: string[] = [];
  return {
    updates,
    logs,
    deps: {
      findPending: async () => [anchor],
      update: async (id, data) => { updates.push({ id, data }); },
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
    confirmations: 2,
    onChainCommitment: anchor.commitment
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps, 10);
  assert.deepEqual(summary, { checked: 1, confirmed: 1, failed: 0, pending: 0, skipped: 0 });
  assert.equal(fixture.updates[0].data.status, "CONFIRMED");
  assert.equal(fixture.updates[0].data.blockNumber, 120n);
  assert.ok(fixture.updates[0].data.confirmedAt instanceof Date);
});

test("worker records FAILED when the transaction or commitment is invalid", async () => {
  const anchor = makeAnchor();
  const fixture = dependencies(anchor, {
    status: "FAILED",
    blockNumber: 121,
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
    confirmations: 0,
    onChainCommitment: "0x" + "00".repeat(32)
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.pending, 1);
  assert.equal(fixture.updates.length, 0);
});

test("worker skips records pinned to a different chain or contract", async () => {
  const anchor = makeAnchor({ chainId: 1n });
  const fixture = dependencies(anchor, {
    status: "CONFIRMED",
    blockNumber: 120,
    confirmations: 2,
    onChainCommitment: anchor.commitment
  });
  const summary = await reconcilePendingAuditAnchors(config, fixture.deps);
  assert.equal(summary.skipped, 1);
  assert.equal(fixture.updates.length, 0);
  assert.equal(fixture.logs.length, 1);
});
