// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

/// @title EVoting
/// @notice Minimal on-chain voting prototype for classroom elections.
/// @dev This contract is transparent, not anonymous: transaction senders and vote calldata are public.
contract EVoting {
    enum ElectionStatus {
        DRAFT,
        OPEN,
        CLOSED
    }

    struct Election {
        string title;
        uint64 startAt;
        uint64 endAt;
        uint64 candidateCount;
        uint64 eligibleVoterCount;
        uint64 totalVotes;
        ElectionStatus status;
    }

    struct Candidate {
        string name;
        uint64 voteCount;
        bool exists;
    }

    address public immutable owner;
    uint256 public nextElectionId = 1;

    mapping(uint256 => Election) private elections;
    mapping(uint256 => mapping(uint256 => Candidate)) private candidates;
    mapping(uint256 => mapping(address => bool)) public isEligible;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    error Unauthorized();
    error InvalidElection();
    error InvalidTitle();
    error InvalidTimeRange();
    error ElectionNotDraft();
    error ElectionNotOpen();
    error ElectionNotClosed();
    error InvalidCandidate();
    error InvalidVoter();
    error NotEligible();
    error AlreadyVoted();
    error ElectionNotInVotingWindow();
    error ElectionNeedsCandidateAndVoter();

    event ElectionCreated(uint256 indexed electionId, string title, uint64 startAt, uint64 endAt);
    event CandidateAdded(uint256 indexed electionId, uint256 indexed candidateId, string name);
    event EligibilityChanged(uint256 indexed electionId, address indexed voter, bool eligible);
    event ElectionOpened(uint256 indexed electionId);
    event ElectionClosed(uint256 indexed electionId);
    event VoteCast(uint256 indexed electionId, uint256 indexed candidateId);

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    modifier electionExists(uint256 electionId) {
        if (elections[electionId].status == ElectionStatus.DRAFT &&
            bytes(elections[electionId].title).length == 0) {
            revert InvalidElection();
        }
        if (electionId == 0 || electionId >= nextElectionId) revert InvalidElection();
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function createElection(
        string calldata title,
        uint64 startAt,
        uint64 endAt
    ) external onlyOwner returns (uint256 electionId) {
        if (bytes(title).length == 0) revert InvalidTitle();
        if (endAt <= startAt || endAt <= block.timestamp) revert InvalidTimeRange();

        electionId = nextElectionId++;
        elections[electionId] = Election({
            title: title,
            startAt: startAt,
            endAt: endAt,
            candidateCount: 0,
            eligibleVoterCount: 0,
            totalVotes: 0,
            status: ElectionStatus.DRAFT
        });

        emit ElectionCreated(electionId, title, startAt, endAt);
    }

    function addCandidate(
        uint256 electionId,
        string calldata name
    ) external onlyOwner electionExists(electionId) returns (uint256 candidateId) {
        Election storage election = elections[electionId];
        if (election.status != ElectionStatus.DRAFT) revert ElectionNotDraft();
        if (bytes(name).length == 0) revert InvalidCandidate();

        candidateId = ++election.candidateCount;
        candidates[electionId][candidateId] = Candidate({
            name: name,
            voteCount: 0,
            exists: true
        });

        emit CandidateAdded(electionId, candidateId, name);
    }

    function setEligibility(
        uint256 electionId,
        address voter,
        bool eligible
    ) external onlyOwner electionExists(electionId) {
        Election storage election = elections[electionId];
        if (election.status != ElectionStatus.DRAFT) revert ElectionNotDraft();
        if (voter == address(0)) revert InvalidVoter();

        bool previous = isEligible[electionId][voter];
        if (previous == eligible) return;

        isEligible[electionId][voter] = eligible;
        if (eligible) {
            election.eligibleVoterCount++;
        } else {
            election.eligibleVoterCount--;
        }

        emit EligibilityChanged(electionId, voter, eligible);
    }

    function openElection(uint256 electionId) external onlyOwner electionExists(electionId) {
        Election storage election = elections[electionId];
        if (election.status != ElectionStatus.DRAFT) revert ElectionNotDraft();
        if (election.candidateCount == 0 || election.eligibleVoterCount == 0) {
            revert ElectionNeedsCandidateAndVoter();
        }
        if (block.timestamp < election.startAt || block.timestamp >= election.endAt) {
            revert ElectionNotInVotingWindow();
        }

        election.status = ElectionStatus.OPEN;
        emit ElectionOpened(electionId);
    }

    function closeElection(uint256 electionId) external onlyOwner electionExists(electionId) {
        Election storage election = elections[electionId];
        if (election.status != ElectionStatus.OPEN) revert ElectionNotOpen();

        election.status = ElectionStatus.CLOSED;
        emit ElectionClosed(electionId);
    }

    function vote(
        uint256 electionId,
        uint256 candidateId
    ) external electionExists(electionId) {
        Election storage election = elections[electionId];
        if (election.status != ElectionStatus.OPEN) revert ElectionNotOpen();
        if (block.timestamp < election.startAt || block.timestamp >= election.endAt) {
            revert ElectionNotInVotingWindow();
        }
        if (!isEligible[electionId][msg.sender]) revert NotEligible();
        if (hasVoted[electionId][msg.sender]) revert AlreadyVoted();

        Candidate storage candidate = candidates[electionId][candidateId];
        if (!candidate.exists) revert InvalidCandidate();

        hasVoted[electionId][msg.sender] = true;
        candidate.voteCount++;
        election.totalVotes++;

        emit VoteCast(electionId, candidateId);
    }

    function getElection(
        uint256 electionId
    ) external view electionExists(electionId) returns (Election memory) {
        return elections[electionId];
    }

    function getCandidate(
        uint256 electionId,
        uint256 candidateId
    ) external view electionExists(electionId) returns (string memory name, uint64 voteCount) {
        Candidate storage candidate = candidates[electionId][candidateId];
        if (!candidate.exists) revert InvalidCandidate();

        name = candidate.name;
        voteCount = elections[electionId].status == ElectionStatus.CLOSED
            ? candidate.voteCount
            : 0;
    }

    function getResults(
        uint256 electionId
    ) external view electionExists(electionId) returns (uint64 totalVotes, Candidate[] memory result) {
        Election storage election = elections[electionId];
        if (election.status != ElectionStatus.CLOSED) revert ElectionNotClosed();

        totalVotes = election.totalVotes;
        result = new Candidate[](election.candidateCount);
        for (uint256 candidateId = 1; candidateId <= election.candidateCount; candidateId++) {
            result[candidateId - 1] = candidates[electionId][candidateId];
        }
    }
}
