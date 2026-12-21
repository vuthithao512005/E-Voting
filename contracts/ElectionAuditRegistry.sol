// SPDX-License-Identifier: MIT
pragma solidity ^0.8.39;

/// @title ElectionAuditRegistry
/// @notice Stores immutable, salted commitments for finalized election-result snapshots.
/// @dev This contract does not receive ballots, candidate choices, voter identities, or salts.
contract ElectionAuditRegistry {
    address public owner;
    address public pendingOwner;

    mapping(bytes32 electionRef => bytes32 commitment) public commitments;

    error Unauthorized();
    error NotPendingOwner();
    error InvalidOwner();
    error InvalidElectionReference();
    error InvalidCommitment();
    error CommitmentConflict(bytes32 electionRef);

    event OwnershipTransferStarted(address indexed currentOwner, address indexed pendingOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event CommitmentAnchored(bytes32 indexed electionRef, bytes32 commitment);

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    constructor() {
        owner = msg.sender;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    /// @notice Starts a two-step publisher-key rotation.
    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert InvalidOwner();
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    /// @notice Completes publisher-key rotation; only the nominated address can accept.
    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();

        address previousOwner = owner;
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnershipTransferred(previousOwner, msg.sender);
    }

    /// @notice Anchors one opaque election reference to one salted snapshot commitment.
    /// @dev Repeating the same pair is idempotent; a different commitment cannot overwrite it.
    function publishCommitment(
        bytes32 electionRef,
        bytes32 commitment
    ) external onlyOwner {
        if (electionRef == bytes32(0)) revert InvalidElectionReference();
        if (commitment == bytes32(0)) revert InvalidCommitment();

        bytes32 existing = commitments[electionRef];
        if (existing != bytes32(0)) {
            if (existing != commitment) revert CommitmentConflict(electionRef);
            return;
        }

        commitments[electionRef] = commitment;
        emit CommitmentAnchored(electionRef, commitment);
    }
}
