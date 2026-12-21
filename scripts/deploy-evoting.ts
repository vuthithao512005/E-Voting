import { network } from "hardhat";

const { ethers } = await network.create();
const [deployer] = await ethers.getSigners();

const contract = await ethers.deployContract("EVoting");
await contract.waitForDeployment();

const address = await contract.getAddress();
const chain = await ethers.provider.getNetwork();

process.stdout.write(
  [
    "EVoting smart contract deployed.",
    "Network chain ID: " + chain.chainId.toString(),
    "Deployer: " + deployer.address,
    "Contract address: " + address,
    "Save the contract address with the election deployment record."
  ].join("\n") + "\n"
);
