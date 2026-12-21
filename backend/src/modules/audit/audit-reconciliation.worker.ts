import { env, isAuditVerificationConfigured } from "../config/env.js";
import { prisma } from "../config/database.js";
import { reconcileElectionAuditTransaction } from "./audit-publisher.js";

export type PendingAuditRecord = {
  id: string;
  electionRef: string;
  commitment: string;
  transactionHash: string;
  chainId: bigint;
  contractAddress: string;
  contractCodeHash: string;
};

export type ReconciliationResult = {
  status: "PENDING" | "CONFIRMED" | "FAILED";
  blockNumber: number | null;
  confirmations: number;
  onChainCommitment: string;
  reason?: string;
};

type WorkerDependencies = {
  findPending: (limit: number) => Promise<PendingAuditRecord[]>;
  reconcile: (record: PendingAuditRecord) => Promise<ReconciliationResult>;
  update: (record: PendingAuditRecord, result: ReconciliationResult) => Promise<void>;
  onError?: (record: PendingAuditRecord, error: unknown) => void;
};

export async function processPendingAuditAnchors(dependencies: WorkerDependencies) {
  const records = await dependencies.findPending(20);
  const summary = { checked: 0, confirmed: 0, failed: 0, pending: 0, errors: 0 };

  for (const record of records) {
    summary.checked += 1;
    try {
      const result = await dependencies.reconcile(record);
      await dependencies.update(record, result);
      if (result.status === "CONFIRMED") summary.confirmed += 1;
      else if (result.status === "FAILED") summary.failed += 1;
      else summary.pending += 1;
    } catch (error) {
      summary.errors += 1;
      dependencies.onError?.(record, error);
    }
  }
  return summary;
}

export async function reconcilePendingAuditAnchors() {
  if (!isAuditVerificationConfigured()) return { checked: 0, confirmed: 0, failed: 0, pending: 0, errors: 0 };

  return processPendingAuditAnchors({
    findPending: async limit => {
      const records = await prisma.electionAuditAnchor.findMany({
        where: { status: "PENDING", transactionHash: { not: null } },
        orderBy: { updatedAt: "asc" },
        take: limit,
        select: {
          id: true,
          electionRef: true,
          commitment: true,
          transactionHash: true,
          chainId: true,
          contractAddress: true,
          contractCodeHash: true
        }
      });
      return records.filter((record): record is typeof record & { transactionHash: string } => Boolean(record.transactionHash));
    },
    reconcile: record => {
      if (
        record.chainId !== BigInt(env.AUDIT_CHAIN_ID!) ||
        record.contractAddress.toLowerCase() !== env.AUDIT_CONTRACT_ADDRESS!.toLowerCase() ||
        record.contractCodeHash.toLowerCase() !== env.AUDIT_CONTRACT_CODE_HASH!.toLowerCase()
      ) {
        throw new Error("AUDIT_CONFIG_MISMATCH: Pending anchor does not match the configured chain and contract.");
      }
      return reconcileElectionAuditTransaction({
        rpcUrl: env.AUDIT_RPC_URL!,
        chainId: env.AUDIT_CHAIN_ID!,
        contractAddress: record.contractAddress,
        contractCodeHash: record.contractCodeHash,
        confirmations: env.AUDIT_CONFIRMATIONS
      }, record.electionRef, record.commitment, record.transactionHash);
    },
    update: async (record, result) => {
      await prisma.electionAuditAnchor.update({
        where: { id: record.id },
        data: {
          status: result.status,
          ...(result.blockNumber === null ? {} : { blockNumber: BigInt(result.blockNumber) }),
          errorMessage: result.reason ?? null,
          confirmedAt: result.status === "CONFIRMED" ? new Date() : null
        }
      });
    },
    onError: (record, error) => {
      const message = error instanceof Error ? error.message : "Unknown reconciliation error";
      console.error("[audit-reconciliation] Failed to reconcile anchor", record.id, message);
    }
  });
}

let interval: ReturnType<typeof setInterval> | null = null;
let running = false;

export function startAuditReconciliationWorker() {
  if (interval || !isAuditVerificationConfigured()) return;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      const summary = await reconcilePendingAuditAnchors();
      if (summary.checked > 0 || summary.errors > 0) {
        console.info("[audit-reconciliation] Cycle completed", summary);
      }
    } catch (error) {
      console.error("[audit-reconciliation] Cycle failed", error);
    } finally {
      running = false;
    }
  };
  void run();
  interval = setInterval(() => void run(), 60_000);
  console.info("[audit-reconciliation] Worker started; interval=60s, batch=20");
}

export function stopAuditReconciliationWorker() {
  if (interval) clearInterval(interval);
  interval = null;
}
