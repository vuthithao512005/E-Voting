import { expect } from "chai";
import { network } from "hardhat";

const { ethers } = await network.create();

describe("ElectionAuditRegistry", function () {
  async function deployRegistry() {
    const [owner, other] = await ethers.getSigners();
    const registry = await ethers.deployContract("ElectionAuditRegistry");
    return { registry, owner, other };
  }

  it("assigns the deployer as the only publisher", async function () {
    const { registry, owner, other } = await deployRegistry();
    const electionRef = ethers.id("opaque-election-reference");
    const commitment = ethers.id("salted-result-snapshot");

    expect(await registry.owner()).to.equal(owner.address);
    await expect(
      registry.connect(other).publishCommitment(electionRef, commitment)
    ).to.be.revertedWithCustomError(registry, "Unauthorized");
  });

  it("rejects zero election references and zero commitments", async function () {
    const { registry } = await deployRegistry();
    const electionRef = ethers.id("opaque-election-reference");
    const commitment = ethers.id("salted-result-snapshot");

    await expect(
      registry.publishCommitment(ethers.ZeroHash, commitment)
    ).to.be.revertedWithCustomError(registry, "InvalidElectionReference");
    await expect(
      registry.publishCommitment(electionRef, ethers.ZeroHash)
    ).to.be.revertedWithCustomError(registry, "InvalidCommitment");
  });

  it("stores a commitment and emits only the opaque reference and commitment", async function () {
    const { registry } = await deployRegistry();
    const electionRef = ethers.id("opaque-election-reference");
    const commitment = ethers.id("salted-result-snapshot");

    await expect(registry.publishCommitment(electionRef, commitment))
      .to.emit(registry, "CommitmentAnchored")
      .withArgs(electionRef, commitment);

    expect(await registry.commitments(electionRef)).to.equal(commitment);
  });

  it("treats publishing the same commitment twice as idempotent", async function () {
    const { registry } = await deployRegistry();
    const electionRef = ethers.id("opaque-election-reference");
    const commitment = ethers.id("salted-result-snapshot");

    await registry.publishCommitment(electionRef, commitment);
    await expect(
      registry.publishCommitment(electionRef, commitment)
    ).not.to.emit(registry, "CommitmentAnchored");

    expect(await registry.commitments(electionRef)).to.equal(commitment);
  });

  it("does not allow a commitment to be overwritten", async function () {
    const { registry } = await deployRegistry();
    const electionRef = ethers.id("opaque-election-reference");
    const firstCommitment = ethers.id("first-snapshot");
    const secondCommitment = ethers.id("different-snapshot");

    await registry.publishCommitment(electionRef, firstCommitment);
    await expect(
      registry.publishCommitment(electionRef, secondCommitment)
    ).to.be.revertedWithCustomError(registry, "CommitmentConflict")
      .withArgs(electionRef);

    expect(await registry.commitments(electionRef)).to.equal(firstCommitment);
  });

  it("keeps commitments isolated between election references", async function () {
    const { registry } = await deployRegistry();
    const firstElection = ethers.id("election-one");
    const secondElection = ethers.id("election-two");
    const firstCommitment = ethers.id("snapshot-one");
    const secondCommitment = ethers.id("snapshot-two");

    await registry.publishCommitment(firstElection, firstCommitment);
    await registry.publishCommitment(secondElection, secondCommitment);

    expect(await registry.commitments(firstElection)).to.equal(firstCommitment);
    expect(await registry.commitments(secondElection)).to.equal(secondCommitment);
  });

  it("detects a transaction receipt removed by a simulated local-chain reorg", async function () {
    const { registry } = await deployRegistry();
    const electionRef = ethers.id("reorg-simulation-election");
    const commitment = ethers.id("reorg-simulation-commitment");

    // Take a snapshot after deployment but before the transaction is mined.
    const snapshotId = await ethers.provider.send("evm_snapshot", []);
    const transaction = await registry.publishCommitment(electionRef, commitment);
    const receipt = await transaction.wait();

    expect(receipt).not.to.equal(null);
    expect(await ethers.provider.getTransactionReceipt(transaction.hash)).not.to.equal(null);
    expect(await registry.commitments(electionRef)).to.equal(commitment);

    // Reverting the snapshot simulates the transaction being removed from
    // the canonical chain after a reorganization.
    const reverted = await ethers.provider.send("evm_revert", [snapshotId]);
    expect(reverted).to.equal(true);
    expect(await ethers.provider.getTransactionReceipt(transaction.hash)).to.equal(null);
    expect(await registry.commitments(electionRef)).to.equal(ethers.ZeroHash);
  });

  it("supports two-step publisher ownership transfer and rejects a zero owner", async function () {
    const { registry, owner, other } = await deployRegistry();

    await expect(
      registry.transferOwnership(ethers.ZeroAddress)
    ).to.be.revertedWithCustomError(registry, "InvalidOwner");

    await registry.transferOwnership(other.address);
    expect(await registry.owner()).to.equal(owner.address);
    expect(await registry.pendingOwner()).to.equal(other.address);

    await expect(
      registry.connect(owner).acceptOwnership()
    ).to.be.revertedWithCustomError(registry, "NotPendingOwner");

    await expect(registry.connect(other).acceptOwnership())
      .to.emit(registry, "OwnershipTransferred")
      .withArgs(owner.address, other.address);

    expect(await registry.owner()).to.equal(other.address);
    expect(await registry.pendingOwner()).to.equal(ethers.ZeroAddress);
    await expect(
      registry.publishCommitment(ethers.id("election"), ethers.id("snapshot"))
    ).to.be.revertedWithCustomError(registry, "Unauthorized");
  });
  it("allows only the current owner to nominate a replacement and invalidates an older pending nominee", async function () {
    const { registry, owner, other } = await deployRegistry();
    const [replacement] = (await ethers.getSigners()).slice(2);

    await expect(
      registry.connect(other).transferOwnership(replacement.address)
    ).to.be.revertedWithCustomError(registry, "Unauthorized");

    await registry.transferOwnership(other.address);
    await registry.transferOwnership(replacement.address);

    expect(await registry.pendingOwner()).to.equal(replacement.address);
    await expect(
      registry.connect(other).acceptOwnership()
    ).to.be.revertedWithCustomError(registry, "NotPendingOwner");

    await registry.connect(replacement).acceptOwnership();
    expect(await registry.owner()).to.equal(replacement.address);
    expect(await registry.pendingOwner()).to.equal(ethers.ZeroAddress);
    expect(owner.address).not.to.equal(replacement.address);
  });

});
