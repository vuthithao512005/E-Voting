import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

describe("EVoting", function () {
  async function createDraftElection() {
    const [owner, voter, other] = await ethers.getSigners();
    const contract = await ethers.deployContract("EVoting");
    const block = await ethers.provider.getBlock("latest");
    if (!block) throw new Error("Missing latest block.");
    const startAt = BigInt(block.timestamp + 60);
    const endAt = startAt + 3_600n;

    await contract.createElection("Class representative election", startAt, endAt);
    return { contract, owner, voter, other, startAt, endAt };
  }

  async function prepareAndOpen(contract: any, voter: string, startAt: bigint) {
    await contract.addCandidate(1n, "Candidate A");
    await contract.addCandidate(1n, "Candidate B");
    await contract.setEligibility(1n, voter, true);
    await networkHelpers.time.increaseTo(Number(startAt));
    await contract.openElection(1n);
  }

  it("assigns the deployer as owner and restricts administration", async function () {
    const { contract, owner, voter, startAt, endAt } = await createDraftElection();

    expect(await contract.owner()).to.equal(owner.address);
    await expect(
      contract.connect(voter).createElection("Unauthorized", startAt, endAt)
    ).to.be.revertedWithCustomError(contract, "Unauthorized");
    await expect(
      contract.connect(voter).addCandidate(1n, "Candidate X")
    ).to.be.revertedWithCustomError(contract, "Unauthorized");
  });

  it("rejects empty titles and invalid time ranges", async function () {
    const [owner] = await ethers.getSigners();
    const contract = await ethers.deployContract("EVoting");
    const block = await ethers.provider.getBlock("latest");
    if (!block) throw new Error("Missing latest block.");
    const startAt = BigInt(block.timestamp + 60);

    await expect(
      contract.createElection("", startAt, startAt + 100n)
    ).to.be.revertedWithCustomError(contract, "InvalidTitle");
    await expect(
      contract.createElection("Invalid time", startAt, startAt)
    ).to.be.revertedWithCustomError(contract, "InvalidTimeRange");
    expect(await contract.owner()).to.equal(owner.address);
    expect(await contract.nextElectionId()).to.equal(1n);
  });

  it("creates candidates and tracks eligible voters without double counting", async function () {
    const { contract, voter, other, startAt, endAt } = await createDraftElection();

    await contract.addCandidate(1n, "Candidate A");
    await contract.setEligibility(1n, voter.address, true);
    await contract.setEligibility(1n, voter.address, true);
    await contract.setEligibility(1n, other.address, true);

    const election = await contract.getElection(1n);
    expect(election.candidateCount).to.equal(1n);
    expect(election.eligibleVoterCount).to.equal(2n);
    expect(election.startAt).to.equal(startAt);
    expect(election.endAt).to.equal(endAt);
    expect(election.status).to.equal(0n);
  });

  it("keeps eligible voter counts correct when eligibility is repeated or revoked", async function () {
    const { contract, voter, other } = await createDraftElection();

    await expect(
      contract.setEligibility(1n, "0x0000000000000000000000000000000000000000", true)
    ).to.be.revertedWithCustomError(contract, "InvalidVoter");

    await contract.setEligibility(1n, voter.address, true);
    await contract.setEligibility(1n, voter.address, true);
    await contract.setEligibility(1n, other.address, true);
    expect((await contract.getElection(1n)).eligibleVoterCount).to.equal(2n);

    await contract.setEligibility(1n, voter.address, false);
    await contract.setEligibility(1n, voter.address, false);
    expect(await contract.isEligible(1n, voter.address)).to.equal(false);
    expect((await contract.getElection(1n)).eligibleVoterCount).to.equal(1n);

    await contract.setEligibility(1n, voter.address, true);
    expect(await contract.isEligible(1n, voter.address)).to.equal(true);
    expect((await contract.getElection(1n)).eligibleVoterCount).to.equal(2n);

    await expect(
      contract.setEligibility(999n, voter.address, true)
    ).to.be.revertedWithCustomError(contract, "InvalidElection");
  });

  it("requires at least one candidate and one eligible voter before opening", async function () {
    const { contract, startAt } = await createDraftElection();
    await networkHelpers.time.increaseTo(Number(startAt));

    await expect(
      contract.openElection(1n)
    ).to.be.revertedWithCustomError(contract, "ElectionNeedsCandidateAndVoter");
  });

  it("cannot open before the configured start time", async function () {
    const { contract, voter } = await createDraftElection();
    await contract.addCandidate(1n, "Candidate A");
    await contract.setEligibility(1n, voter.address, true);

    await expect(
      contract.openElection(1n)
    ).to.be.revertedWithCustomError(contract, "ElectionNotInVotingWindow");
  });

  it("accepts one vote from each eligible voter and rejects duplicate or invalid votes", async function () {
    const { contract, owner, voter, other, startAt } = await createDraftElection();
    await contract.addCandidate(1n, "Candidate A");
    await contract.addCandidate(1n, "Candidate B");
    await contract.setEligibility(1n, voter.address, true);
    await contract.setEligibility(1n, other.address, true);
    await networkHelpers.time.increaseTo(Number(startAt));
    await contract.openElection(1n);

    await expect(
      contract.connect(owner).vote(1n, 1n)
    ).to.be.revertedWithCustomError(contract, "NotEligible");

    await expect(
      contract.connect(other).vote(1n, 999n)
    ).to.be.revertedWithCustomError(contract, "InvalidCandidate");

    await expect(contract.connect(voter).vote(1n, 1n))
      .to.emit(contract, "VoteCast")
      .withArgs(1n, 1n);

    await expect(
      contract.connect(voter).vote(1n, 2n)
    ).to.be.revertedWithCustomError(contract, "AlreadyVoted");

    expect(await contract.hasVoted(1n, voter.address)).to.equal(true);
    expect(await contract.hasVoted(1n, other.address)).to.equal(false);
    const election = await contract.getElection(1n);
    expect(election.totalVotes).to.equal(1n);
  });

  it("rejects a vote exactly at endAt because the voting window is end-exclusive", async function () {
    const { contract, voter, startAt, endAt } = await createDraftElection();
    await prepareAndOpen(contract, voter.address, startAt);

    await networkHelpers.time.increaseTo(Number(endAt));

    await expect(
      contract.connect(voter).vote(1n, 1n)
    ).to.be.revertedWithCustomError(contract, "ElectionNotInVotingWindow");

    expect(await contract.hasVoted(1n, voter.address)).to.equal(false);
    const election = await contract.getElection(1n);
    expect(election.totalVotes).to.equal(0n);
    const [, visibleVotes] = await contract.getCandidate(1n, 1n);
    expect(visibleVotes).to.equal(0n);
  });

  it("does not return interim totals through read methods and exposes results only after closing", async function () {
    const { contract, owner, voter, startAt } = await createDraftElection();
    await prepareAndOpen(contract, voter.address, startAt);

    await contract.connect(voter).vote(1n, 2n);
    const [candidateName, interimVotes] = await contract.getCandidate(1n, 2n);
    expect(candidateName).to.equal("Candidate B");
    expect(interimVotes).to.equal(0n);

    await expect(
      contract.getResults(1n)
    ).to.be.revertedWithCustomError(contract, "ElectionNotClosed");

    await contract.closeElection(1n);
    const [totalVotes, candidates] = await contract.getResults(1n);
    expect(totalVotes).to.equal(1n);
    expect(candidates[0].voteCount).to.equal(0n);
    expect(candidates[1].voteCount).to.equal(1n);

    const [, visibleVotes] = await contract.getCandidate(1n, 2n);
    expect(visibleVotes).to.equal(1n);
    const election = await contract.getElection(1n);
    expect(election.status).to.equal(2n);

    await expect(
      contract.connect(voter).vote(1n, 1n)
    ).to.be.revertedWithCustomError(contract, "ElectionNotOpen");
    await expect(
      contract.connect(owner).closeElection(1n)
    ).to.be.revertedWithCustomError(contract, "ElectionNotOpen");
  });

  it("prevents eligibility changes after an election is opened", async function () {
    const { contract, voter, other, startAt } = await createDraftElection();
    await prepareAndOpen(contract, voter.address, startAt);

    await expect(
      contract.setEligibility(1n, other.address, true)
    ).to.be.revertedWithCustomError(contract, "ElectionNotDraft");
    await expect(
      contract.addCandidate(1n, "Late candidate")
    ).to.be.revertedWithCustomError(contract, "ElectionNotDraft");
  });
});
