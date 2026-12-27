import { Contract, Interface, JsonRpcProvider, Wallet, getAddress, keccak256, ZeroHash } from "ethers";

const AUDIT_ABI = [
  "function owner() view returns (address)",
  "function commitments(bytes32 electionRef) view returns (bytes32)",
  "function publishCommitment(bytes32 electionRef, bytes32 commitment)",
  "event CommitmentAnchored(bytes32 indexed electionRef, bytes32 commitment)"
];
const AUDIT_INTERFACE = new Interface(AUDIT_ABI);

export type AuditPublisherConfig = {
  rpcUrl: string;
  chainId: number;
  contractAddress: string;
  contractCodeHash: string;
  privateKey: string;
  confirmations: number;
};

export type AuditPublishResult = {
  transactionHash: string | null;
  blockNumber: number | null;
  blockHash: string | null;
  alreadyAnchored: boolean;
  confirmed: boolean;
};

export async function publishElectionCommitment(
  config: AuditPublisherConfig,
  electionRef: string,
  commitment: string,
  onSubmitted: (transactionHash: string) => Promise<void>
): Promise<AuditPublishResult> {
  const provider = new JsonRpcProvider(config.rpcUrl);
  try {
    const network = await provider.getNetwork();
    if (network.chainId !== BigInt(config.chainId)) {
      throw new Error(`AUDIT_CHAIN_MISMATCH: Expected chain ${config.chainId}, received ${network.chainId}.`);
    }

    const code = await provider.getCode(config.contractAddress);
    if (!code || code === "0x") throw new Error("AUDIT_CONTRACT_NOT_DEPLOYED: No contract bytecode at configured address.");
    if (keccak256(code).toLowerCase() !== config.contractCodeHash.toLowerCase()) {
      throw new Error("AUDIT_CONTRACT_CODE_MISMATCH: Deployed runtime bytecode does not match the configured allowlisted hash.");
    }

    const wallet = new Wallet(config.privateKey, provider);
    const contract = new Contract(config.contractAddress, AUDIT_ABI, wallet) as any;
    const owner = getAddress(await contract.getFunction("owner").staticCall());
    if (owner !== getAddress(wallet.address)) {
      throw new Error("AUDIT_PUBLISHER_NOT_OWNER: Configured publisher wallet is not the contract owner.");
    }

    const existing = String(await contract.getFunction("commitments").staticCall(electionRef));
    if (existing.toLowerCase() !== ZeroHash.toLowerCase()) {
      if (existing.toLowerCase() !== commitment.toLowerCase()) {
        throw new Error("AUDIT_COMMITMENT_CONFLICT: Blockchain already stores a different commitment for this election reference.");
      }

      // Recover the original transaction from the contract event instead of
      // marking the database record CONFIRMED with missing transaction metadata.
      const eventTopic = AUDIT_INTERFACE.getEvent("CommitmentAnchored")!.topicHash;
      const logs = await provider.getLogs({
        address: config.contractAddress,
        topics: [eventTopic, electionRef],
        fromBlock: 0,
        toBlock: "latest"
      });

      for (const log of logs.reverse()) {
        let parsed;
        try {
          parsed = AUDIT_INTERFACE.parseLog(log);
        } catch {
          continue;
        }
        if (
          !parsed ||
          parsed.name !== "CommitmentAnchored" ||
          String(parsed.args.electionRef).toLowerCase() !== electionRef.toLowerCase() ||
          String(parsed.args.commitment).toLowerCase() !== commitment.toLowerCase()
        ) continue;

        const receipt = await provider.getTransactionReceipt(log.transactionHash);
        const transaction = await provider.getTransaction(log.transactionHash);
        if (
          !receipt ||
          receipt.status !== 1 ||
          !transaction?.to ||
          getAddress(transaction.to) !== getAddress(config.contractAddress) ||
          receipt.blockHash.toLowerCase() !== log.blockHash.toLowerCase()
        ) continue;

        const canonicalBlock = await provider.getBlock(receipt.blockNumber);
        if (!canonicalBlock?.hash || canonicalBlock.hash.toLowerCase() !== receipt.blockHash.toLowerCase()) continue;

        const matchingReceiptEvent = receipt.logs.some(receiptLog => {
          if (getAddress(receiptLog.address) !== getAddress(config.contractAddress)) return false;
          try {
            const receiptParsed = AUDIT_INTERFACE.parseLog(receiptLog);
            return Boolean(
              receiptParsed &&
              receiptParsed.name === "CommitmentAnchored" &&
              String(receiptParsed.args.electionRef).toLowerCase() === electionRef.toLowerCase() &&
              String(receiptParsed.args.commitment).toLowerCase() === commitment.toLowerCase()
            );
          } catch {
            return false;
          }
        });
        if (!matchingReceiptEvent) continue;

        await onSubmitted(receipt.hash);
        const latestBlock = await provider.getBlockNumber();
        const confirmations = Math.max(0, latestBlock - receipt.blockNumber + 1);
        return {
          transactionHash: receipt.hash,
          blockNumber: receipt.blockNumber,
          blockHash: receipt.blockHash,
          alreadyAnchored: true,
          confirmed: confirmations >= config.confirmations
        };
      }

      throw new Error("AUDIT_ANCHOR_EVENT_NOT_FOUND: Commitment exists on-chain, but its original confirmed transaction could not be recovered. No transaction metadata was fabricated.");
    }

    const transaction = await contract.getFunction("publishCommitment")(electionRef, commitment);
    await onSubmitted(transaction.hash);
    const receipt = await transaction.wait(config.confirmations);
    if (!receipt || receipt.status !== 1) throw new Error("AUDIT_TRANSACTION_FAILED: Blockchain transaction was not confirmed successfully.");
    return {
      transactionHash: transaction.hash,
      blockNumber: receipt.blockNumber,
      blockHash: receipt.blockHash,
      alreadyAnchored: false,
      confirmed: true
    };
  } finally {
    provider.destroy();
  }
}


export type AuditReadConfig = {
  rpcUrl: string;
  chainId: number;
  contractAddress: string;
  contractCodeHash: string;
  confirmations: number;
};

async function connectReadOnly(config: AuditReadConfig) {
  const provider = new JsonRpcProvider(config.rpcUrl);
  try {
    const network = await provider.getNetwork();
    if (network.chainId !== BigInt(config.chainId)) {
      throw new Error(`AUDIT_CHAIN_MISMATCH: Expected chain ${config.chainId}, received ${network.chainId}.`);
    }
    const code = await provider.getCode(config.contractAddress);
    if (!code || code === "0x") {
      throw new Error("AUDIT_CONTRACT_NOT_DEPLOYED: No contract bytecode at configured address.");
    }
    if (keccak256(code).toLowerCase() !== config.contractCodeHash.toLowerCase()) {
      throw new Error("AUDIT_CONTRACT_CODE_MISMATCH: Deployed runtime bytecode does not match the configured allowlisted hash.");
    }
    return {
      provider,
      contract: new Contract(config.contractAddress, AUDIT_ABI, provider) as any
    };
  } catch (error) {
    provider.destroy();
    throw error;
  }
}

export async function readOnChainElectionCommitment(
  config: AuditReadConfig,
  electionRef: string
): Promise<{ onChainCommitment: string; exists: boolean }> {
  const { provider, contract } = await connectReadOnly(config);
  try {
    const onChainCommitment = String(await contract.getFunction("commitments").staticCall(electionRef));
    return {
      onChainCommitment,
      exists: onChainCommitment.toLowerCase() !== ZeroHash.toLowerCase()
    };
  } finally {
    provider.destroy();
  }
}

export async function reconcileElectionAuditTransaction(
  config: AuditReadConfig,
  electionRef: string,
  expectedCommitment: string,
  transactionHash: string
): Promise<{
  status: "PENDING" | "CONFIRMED" | "FAILED";
  blockNumber: number | null;
  blockHash: string | null;
  confirmations: number;
  onChainCommitment: string;
  reason?: string;
}> {
  const { provider, contract } = await connectReadOnly(config);
  try {
    const onChainCommitment = String(await contract.getFunction("commitments").staticCall(electionRef));
    if (onChainCommitment.toLowerCase() !== ZeroHash.toLowerCase() &&
        onChainCommitment.toLowerCase() !== expectedCommitment.toLowerCase()) {
      return {
        status: "FAILED",
        blockNumber: null,
        blockHash: null,
        confirmations: 0,
        onChainCommitment,
        reason: "AUDIT_COMMITMENT_CONFLICT: On-chain commitment differs from the stored commitment."
      };
    }

    const receipt = await provider.getTransactionReceipt(transactionHash);
    if (!receipt) {
      return {
        status: "PENDING",
        blockNumber: null,
        blockHash: null,
        confirmations: 0,
        onChainCommitment
      };
    }
    const transaction = await provider.getTransaction(transactionHash);
    if (!transaction) {
      return {
        status: "PENDING",
        blockNumber: null,
        blockHash: null,
        confirmations: 0,
        onChainCommitment
      };
    }
    if (!transaction.to || getAddress(transaction.to) !== getAddress(config.contractAddress)) {
      return {
        status: "FAILED",
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        confirmations: 0,
        onChainCommitment,
        reason: "AUDIT_TRANSACTION_TARGET_MISMATCH: Transaction did not call the configured audit registry."
      };
    }
    const canonicalBlock = await provider.getBlock(receipt.blockNumber);
    if (!canonicalBlock?.hash || canonicalBlock.hash.toLowerCase() !== receipt.blockHash.toLowerCase()) {
      return {
        status: "PENDING",
        blockNumber: null,
        blockHash: null,
        confirmations: 0,
        onChainCommitment
      };
    }
    if (receipt.status !== 1) {
      return {
        status: "FAILED",
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        confirmations: 0,
        onChainCommitment,
        reason: "AUDIT_TRANSACTION_FAILED: The transaction receipt reports failure."
      };
    }
    const matchingAnchorEvent = receipt.logs.some(log => {
      if (getAddress(log.address) !== getAddress(config.contractAddress)) return false;
      try {
        const parsed = AUDIT_INTERFACE.parseLog(log);
        return Boolean(
          parsed &&
          parsed.name === "CommitmentAnchored" &&
          String(parsed.args.electionRef).toLowerCase() === electionRef.toLowerCase() &&
          String(parsed.args.commitment).toLowerCase() === expectedCommitment.toLowerCase()
        );
      } catch {
        return false;
      }
    });
    if (!matchingAnchorEvent) {
      return {
        status: "FAILED",
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        confirmations: 0,
        onChainCommitment,
        reason: "AUDIT_EVENT_MISMATCH: Transaction did not emit the expected CommitmentAnchored event."
      };
    }
    if (onChainCommitment.toLowerCase() !== expectedCommitment.toLowerCase()) {
      return {
        status: "FAILED",
        blockNumber: receipt.blockNumber,
        blockHash: receipt.blockHash,
        confirmations: 0,
        onChainCommitment,
        reason: "AUDIT_COMMITMENT_MISSING: Successful transaction does not match the registry state."
      };
    }

    const latestBlock = await provider.getBlockNumber();
    const confirmations = Math.max(0, latestBlock - receipt.blockNumber + 1);
    return {
      status: confirmations >= config.confirmations ? "CONFIRMED" : "PENDING",
      blockNumber: receipt.blockNumber,
      blockHash: receipt.blockHash,
      confirmations,
      onChainCommitment
    };
  } finally {
    provider.destroy();
  }
}
