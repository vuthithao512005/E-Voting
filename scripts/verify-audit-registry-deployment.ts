import { readFile } from "node:fs/promises";
import { network } from "hardhat";
import { ethers as ethersLib } from "ethers";

type DeploymentMetadata = {
  contract?: string;
  chainId?: string;
  deployer?: string;
  owner?: string;
  contractAddress?: string;
  runtimeCodeHash?: string;
  transactionHash?: string;
  receiptStatus?: number;
  blockNumber?: number;
};

const metadataPath = process.env.DEPLOYMENT_METADATA_PATH;
const expectedChainId = process.env.EXPECTED_CHAIN_ID;
if (!metadataPath) throw new Error("DEPLOYMENT_METADATA_PATH is required.");
if (!expectedChainId || !/^\d+$/.test(expectedChainId) || BigInt(expectedChainId) <= 0n) {
  throw new Error("EXPECTED_CHAIN_ID must be a positive integer.");
}

const metadata = JSON.parse(await readFile(metadataPath, "utf8")) as DeploymentMetadata;
if (metadata.contract !== "ElectionAuditRegistry") {
  throw new Error("Deployment metadata does not identify ElectionAuditRegistry.");
}
const addressPattern = /^0x[a-fA-F0-9]{40}$/;
const hashPattern = /^0x[a-fA-F0-9]{64}$/;
if (metadata.chainId !== expectedChainId) throw new Error("Metadata chain ID does not match the expected chain.");
if (!addressPattern.test(metadata.contractAddress ?? "")) throw new Error("Invalid contract address in metadata.");
if (!addressPattern.test(metadata.deployer ?? "")) throw new Error("Invalid deployer address in metadata.");
if (!addressPattern.test(metadata.owner ?? "")) throw new Error("Invalid owner address in metadata.");
if (metadata.owner!.toLowerCase() !== metadata.deployer!.toLowerCase()) {
  throw new Error("Metadata owner does not match deployer.");
}
if (metadata.receiptStatus !== 1) throw new Error("Metadata does not record a successful deployment receipt.");
if (!hashPattern.test(metadata.transactionHash ?? "")) throw new Error("Invalid transaction hash in metadata.");
if (!hashPattern.test(metadata.runtimeCodeHash ?? "")) throw new Error("Invalid runtime code hash in metadata.");

const { ethers } = await network.create();
const actualNetwork = await ethers.provider.getNetwork();
if (actualNetwork.chainId !== BigInt(expectedChainId)) {
  throw new Error(`Connected to chain ${actualNetwork.chainId}, expected ${expectedChainId}.`);
}

const receipt = await ethers.provider.getTransactionReceipt(metadata.transactionHash!);
if (!receipt || receipt.status !== 1) throw new Error("Deployment transaction receipt is missing or unsuccessful.");
if (!receipt.contractAddress || receipt.contractAddress.toLowerCase() !== metadata.contractAddress!.toLowerCase()) {
  throw new Error("On-chain receipt contract address does not match deployment metadata.");
}
if (receipt.blockNumber !== metadata.blockNumber) throw new Error("Receipt block number does not match deployment metadata.");
const transaction = await ethers.provider.getTransaction(metadata.transactionHash!);
if (!transaction || transaction.from.toLowerCase() !== metadata.deployer!.toLowerCase()) {
  throw new Error("Deployment transaction sender does not match metadata.");
}
if (transaction.to !== null) {
  throw new Error("Recorded transaction is not a contract-creation transaction.");
}
const runtimeCode = await ethers.provider.getCode(metadata.contractAddress!);
if (!runtimeCode || runtimeCode === "0x") throw new Error("No runtime bytecode found at deployed address.");
if (ethersLib.keccak256(runtimeCode) !== metadata.runtimeCodeHash) {
  throw new Error("On-chain runtime bytecode hash does not match deployment metadata.");
}
const registry = await ethers.getContractAt("ElectionAuditRegistry", metadata.contractAddress!);
const actualOwner = await registry.owner();
if (actualOwner.toLowerCase() !== metadata.owner!.toLowerCase()) {
  throw new Error("On-chain contract owner does not match deployment metadata.");
}

process.stdout.write(JSON.stringify({
  verified: true,
  chainId: actualNetwork.chainId.toString(),
  contractAddress: metadata.contractAddress,
  transactionHash: metadata.transactionHash,
  blockNumber: receipt.blockNumber,
  blockHash: receipt.blockHash,
  runtimeCodeHash: ethersLib.keccak256(runtimeCode),
  owner: actualOwner
}, null, 2) + "\n");
