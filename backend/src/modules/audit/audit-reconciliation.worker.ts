import { env, isAuditChainReaderConfigured } from "../../config/env.js";
import { prisma } from "../../config/database.js";
import {
  reconcileElectionAuditTransaction,
  type AuditReadConfig
} from "./audit-publisher.js";

export type PendingAuditAnchor = {
  id: string;
  status: "PENDING" | "CONFIRMED" | "FAILED";
  electionRef: string;
  commitment: string;
  chainId: bigint;
  contractAddress: string;
  contractCodeHash: string;
  transactionHash: string | null;
  blockNumber: bigint | null;
  blockHash: string | null;
  confirmedAt: Date | null;
  errorMessage: string | null;
};

export type AuditReconciliationUpdate = {
  status: "PENDING" | "CONFIRMED" | "FAILED";
  blockNumber: bigint | null;
  blockHash: string | null;
  errorMessage: string | null;
  confirmedAt: Date | null;
};

export type AuditReconciliationDependencies = {
  findPending: (take: number) => Promise<PendingAuditAnchor[]>;
  update: (id: string, data: AuditReconciliationUpdate) => Promise<unknown>;
  markRetry: (id: string, errorMessage: string) => Promise<unknown>;
  reconcile: typeof reconcileElectionAuditTransaction;
  log: (message: string) => void;
};

const defaultDependencies: AuditReconciliationDependencies = {
  findPending: async take => prisma.electionAuditAnchor.findMany({
    where: {
      status: { in: ["PENDING", "CONFIRMED"] },
      transactionHash: { not: null },
      chainId: BigInt(env.AUDIT_CHAIN_ID!),
      contractAddress: { equals: env.AUDIT_CONTRACT_ADDRESS!, mode: "insensitive" },
      contractCodeHash: { equals: env.AUDIT_CONTRACT_CODE_HASH!, mode: "insensitive" }
    },
    orderBy: { updatedAt: "asc" },
    take,
    select: {
      id: true,
      status: true,
      electionRef: true,
      commitment: true,
      chainId: true,
      contractAddress: true,
      contractCodeHash: true,
      transactionHash: true,
      blockNumber: true,
      blockHash: true,
      confirmedAt: true,
      errorMessage: true
    }
  }),
  update: (id, data) => prisma.electionAuditAnchor.update({ where: { id }, data }),
  markRetry: (id, errorMessage) => prisma.electionAuditAnchor.update({
    where: { id },
    data: { errorMessage }
  }),
  reconcile: reconcileElectionAuditTransaction,
  log: message => console.warn(message)
};

export type AuditReconciliationSummary = {
  checked: number;
  confirmed: number;
  failed: number;
  pending: number;
  skipped: number;
};

export async function reconcilePendingAuditAnchors(
  config: AuditReadConfig,
  dependencies: AuditReconciliationDependencies = defaultDependencies,
  batchSize = 20
): Promise<AuditReconciliationSummary> {
  const anchors = await dependencies.findPending(batchSize);
  const summary: AuditReconciliationSummary = {
    checked: 0,
    confirmed: 0,
    failed: 0,
    pending: 0,
    skipped: 0
  };

  for (const anchor of anchors) {
    if (!anchor.transactionHash) {
      summary.skipped += 1;
      continue;
    }
    if (
      anchor.chainId !== BigInt(config.chainId) ||
      anchor.contractAddress.toLowerCase() !== config.contractAddress.toLowerCase() ||
      anchor.contractCodeHash.toLowerCase() !== config.contractCodeHash.toLowerCase()
    ) {
      summary.skipped += 1;
      dependencies.log("Audit reconciliation skipped: stored chain/contract configuration differs from the active allowlist.");
      continue;
    }

    summary.checked += 1;
    try {
      const result = await dependencies.reconcile(
        config,
        anchor.electionRef,
        anchor.commitment,
        anchor.transactionHash
      );
      const blockNumber = result.blockNumber === null ? null : BigInt(result.blockNumber);
      const blockHash = result.blockHash;
      const blockChanged = Boolean(anchor.blockHash && result.blockHash && anchor.blockHash.toLowerCase() !== result.blockHash.toLowerCase());
      const confirmedAt = result.status === "CONFIRMED"
        ? (blockChanged ? new Date() : anchor.confirmedAt ?? new Date())
        : null;
      const errorMessage = result.reason ?? null;
      await dependencies.update(anchor.id, {
        status: result.status,
        blockNumber,
        blockHash,
        errorMessage,
        confirmedAt
      });

      if (result.status === "CONFIRMED") summary.confirmed += 1;
      else if (result.status === "FAILED") summary.failed += 1;
      else summary.pending += 1;
    } catch (error) {
      summary.skipped += 1;
      const detail = error instanceof Error ? error.message : "Unknown RPC reconciliation error.";
      const retryMessage = "AUDIT_RECONCILIATION_RETRY: " + detail.slice(0, 260);
      try {
        // Prisma refreshes @updatedAt, moving this transiently failing record
        // behind other older anchors in the next oldest-first batch.
        await dependencies.markRetry(anchor.id, retryMessage);
      } catch (persistError) {
        const persistDetail = persistError instanceof Error ? persistError.message : "Unknown retry metadata persistence error.";
        dependencies.log("Audit reconciliation retry metadata could not be saved: " + persistDetail.slice(0, 200));
      }
      dependencies.log("Audit reconciliation failed; anchor status was preserved for retry: " + detail.slice(0, 300));
    }
  }

  return summary;
}

export function startAuditReconciliationWorker(): () => void {
  if (!isAuditChainReaderConfigured()) {
    console.info("Audit reconciliation worker disabled: AUDIT_RPC_URL/CHAIN_ID/CONTRACT_ADDRESS/CODE_HASH are not fully configured.");
    return () => undefined;
  }

  const config: AuditReadConfig = {
    rpcUrl: env.AUDIT_RPC_URL!,
    chainId: env.AUDIT_CHAIN_ID!,
    contractAddress: env.AUDIT_CONTRACT_ADDRESS!,
    contractCodeHash: env.AUDIT_CONTRACT_CODE_HASH!,
    confirmations: env.AUDIT_CONFIRMATIONS
  };
  let running = false;

  const run = async () => {
    if (running) return;
    running = true;
    try {
      const summary = await reconcilePendingAuditAnchors(config, defaultDependencies, env.AUDIT_RECONCILE_BATCH_SIZE);
      if (summary.confirmed || summary.failed) {
        console.info("Audit reconciliation completed: " + JSON.stringify(summary));
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : "Unknown reconciliation worker error.";
      console.error("Audit reconciliation worker error: " + detail.slice(0, 300));
    } finally {
      running = false;
    }
  };

  void run();
  const timer = setInterval(() => void run(), env.AUDIT_RECONCILE_INTERVAL_MS);
  timer.unref();
  console.info("Audit reconciliation worker started.");
  return () => clearInterval(timer);
}
