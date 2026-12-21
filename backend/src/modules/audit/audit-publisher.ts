import { Contract, JsonRpcProvider, Wallet, getAddress, keccak256, ZeroHash } from "ethers";

const AUDIT_ABI = [
  "function owner() view returns (address)",
  "function commitments(bytes32 electionRef) view returns (bytes32)",
  "function publishCommitment(bytes32 electionRef, bytes32 commitment)"
];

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
  alreadyAnchored: boolean;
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
      return { transactionHash: null, blockNumber: null, alreadyAnchored: true };
    }

    const transaction = await contract.getFunction("publishCommitment")(electionRef, commitment);
    await onSubmitted(transaction.hash);
    const receipt = await transaction.wait(config.confirmations);
    if (!receipt || receipt.status !== 1) throw new Error("AUDIT_TRANSACTION_FAILED: Blockchain transaction was not confirmed successfully.");
    return {
      transactionHash: transaction.hash,
      blockNumber: receipt.blockNumber,
      alreadyAnchored: false
    };
  } finally {
    provider.destroy();
  }
}
