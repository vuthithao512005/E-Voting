import { network } from "hardhat";

const { ethers } = await network.create();
const chain = await ethers.provider.getNetwork();
const expectedChainId = process.env.EXPECTED_CHAIN_ID;

if (expectedChainId) {
  if (!/^\\d+$/.test(expectedChainId)) {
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

const contractAddress = await registry.getAddress();
const runtimeCode = await ethers.provider.getCode(contractAddress);
if (!runtimeCode || runtimeCode === "0x") {
  throw new Error("Deployment completed but runtime bytecode was not found.");
}

const owner = await registry.owner();
if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
  throw new Error("Unexpected registry owner after deployment.");
}

const receipt = deploymentTransaction ? await deploymentTransaction.wait() : null;
const output = {
  contract: "ElectionAuditRegistry",
  chainId: chain.chainId.toString(),
  deployer: deployer.address,
  owner,
  contractAddress,
  runtimeCodeHash: ethers.keccak256(runtimeCode),
  transactionHash: deploymentTransaction?.hash ?? null,
  blockNumber: receipt?.blockNumber ?? null
};

process.stdout.write(JSON.stringify(output, null, 2) + "\n");
