import { network } from "hardhat";

const { ethers } = await network.create();
const chain = await ethers.provider.getNetwork();
const expectedChainId = process.env.EXPECTED_CHAIN_ID;

if (expectedChainId) {
  if (!/^\d+$/.test(expectedChainId) || BigInt(expectedChainId) <= 0n) {
    throw new Error("EXPECTED_CHAIN_ID must be a positive integer.");
  }
  if (chain.chainId !== BigInt(expectedChainId)) {
    throw new Error(`Refusing deployment: expected chain ${expectedChainId}, received ${chain.chainId}.`);
  }
}

const [deployer] = await ethers.getSigners();
const registry = await ethers.deployContract("ElectionAuditRegistry");
const deploymentTransaction = registry.deploymentTransaction();
await registry.waitForDeployment();

if (!deploymentTransaction) {
  throw new Error("Deployment transaction was not created.");
}
const receipt = await deploymentTransaction.wait();
if (!receipt || receipt.status !== 1) {
  throw new Error("Deployment transaction was not confirmed successfully.");
}

const deployedNetwork = await ethers.provider.getNetwork();
if (deployedNetwork.chainId !== chain.chainId) {
  throw new Error("Network chain ID changed during deployment; refusing to report success.");
}

const contractAddress = await registry.getAddress();
if (!receipt.contractAddress || receipt.contractAddress.toLowerCase() !== contractAddress.toLowerCase()) {
  throw new Error("Deployment receipt contract address does not match the registry address.");
}
const runtimeCode = await ethers.provider.getCode(contractAddress);
if (!runtimeCode || runtimeCode === "0x") {
  throw new Error("Deployment completed but runtime bytecode was not found.");
}

const owner = await registry.owner();
if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
  throw new Error("Unexpected registry owner after deployment.");
}

const output = {
  contract: "ElectionAuditRegistry",
  chainId: chain.chainId.toString(),
  deployer: deployer.address,
  owner,
  contractAddress,
  runtimeCodeHash: ethers.keccak256(runtimeCode),
  transactionHash: deploymentTransaction.hash,
  receiptStatus: receipt.status,
  blockNumber: receipt.blockNumber
};

process.stdout.write(JSON.stringify(output, null, 2) + "\n");
