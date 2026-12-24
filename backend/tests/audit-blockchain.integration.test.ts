import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { createServer, type Server } from "node:http";
import jwt from "jsonwebtoken";
import { Interface, JsonRpcProvider, Wallet, keccak256, toUtf8Bytes } from "ethers";
import app from "../src/app.js";
import { env } from "../src/config/env.js";

const integrationEnabled = process.env.EVOTING_AUDIT_BLOCKCHAIN_INTEGRATION === "1";

test("Backend publishes an audit commitment to Hardhat and reconciles it into PostgreSQL", {
  skip: !integrationEnabled
}, async () => {
  const requiredEnv = [
    "AUDIT_RPC_URL",
    "AUDIT_CHAIN_ID",
    "AUDIT_CONTRACT_ADDRESS",
    "AUDIT_CONTRACT_CODE_HASH",
    "AUDIT_PUBLISHER_PRIVATE_KEY",
    "DATABASE_URL"
  ];
  for (const key of requiredEnv) assert.ok(process.env[key], key + " must be configured for the audit integration test.");

  const { prisma } = await import("../src/config/database.js");
  const { createAuditCommitment, encryptVerificationPayload } =
    await import("../src/modules/audit/audit-commitment.js");
  const {
    publishElectionCommitment,
    readOnChainElectionCommitment,
    reconcileElectionAuditTransaction
  } = await import("../src/modules/audit/audit-publisher.js");
  const { reconcilePendingAuditAnchors } = await import("../src/modules/audit/audit-reconciliation.worker.js");

  const suffix = randomUUID();
  let classId: string | undefined;
  let studentId: string | undefined;
  let adminId: string | undefined;
  let electionId: string | undefined;
  let publishElectionId: string | undefined;
  let httpServer: Server | undefined;

  const chainId = Number(process.env.AUDIT_CHAIN_ID);
  const rpcUrl = process.env.AUDIT_RPC_URL!;
  const contractAddress = process.env.AUDIT_CONTRACT_ADDRESS!;
  const contractCodeHash = process.env.AUDIT_CONTRACT_CODE_HASH!;
  const privateKey = process.env.AUDIT_PUBLISHER_PRIVATE_KEY!;
  const confirmations = 1;
  const publisherConfig = {
    rpcUrl,
    chainId,
    contractAddress,
    contractCodeHash,
    privateKey,
    confirmations
  };
  const readerConfig = {
    rpcUrl,
    chainId,
    contractAddress,
    contractCodeHash,
    confirmations
  };

  try {
    const schoolClass = await prisma.class.create({
      data: { code: "AUDIT-" + suffix.slice(0, 8), name: "Audit Blockchain Integration" }
    });
    classId = schoolClass.id;

    const student = await prisma.student.create({
      data: {
        classId,
        studentCode: "AUDIT" + suffix.slice(0, 8),
        fullName: "Audit Integration Test",
        email: "audit-" + suffix + "@example.test",
        passwordHash: "integration-test-only"
      }
    });
    studentId = student.id;

    const admin = await prisma.student.create({
      data: {
        classId,
        studentCode: "AUDITADMIN" + suffix.slice(0, 6),
        fullName: "Audit Integration Admin",
        email: "audit-admin-" + suffix + "@example.test",
        passwordHash: "integration-test-only",
        role: "ADMIN"
      }
    });
    adminId = admin.id;

    const election = await prisma.election.create({
      data: {
        title: "Audit Blockchain Integration " + suffix,
        startAt: new Date("2030-01-01T00:00:00.000Z"),
        endAt: new Date("2030-01-02T00:00:00.000Z"),
        createdById: student.id
      }
    });
    electionId = election.id;

    const electionRef = keccak256(toUtf8Bytes("audit-integration-election:" + suffix));
    const snapshot = {
      version: 1,
      electionRef,
      summary: { totalVotes: 0, eligibleCount: 0 },
      candidates: []
    };
    const salt = "0x" + randomBytes(32).toString("hex");
    const commitment = createAuditCommitment(snapshot, salt);
    const encryptedVerificationData = encryptVerificationPayload(
      { snapshot, salt },
      randomBytes(32).toString("hex")
    );
    assert.equal(encryptedVerificationData.includes(salt), false);
    let anchorId: string | undefined;
    let submittedTransactionHash: string | undefined;

    const snapshotResponse = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "evm_snapshot", params: [], id: 1 })
    });
    assert.equal(snapshotResponse.status, 200);
    const snapshotBody = await snapshotResponse.json() as { result?: string; error?: unknown };
    assert.ok(snapshotBody.result, "Hardhat must create a pre-publication chain snapshot.");

    const published = await publishElectionCommitment(
      publisherConfig,
      electionRef,
      commitment,
      async transactionHash => {
        submittedTransactionHash = transactionHash;
        const anchor = await prisma.electionAuditAnchor.create({
          data: {
            electionId: election.id,
            electionRef,
            commitment,
            chainId: BigInt(chainId),
            contractAddress,
            contractCodeHash,
            transactionHash,
            status: "PENDING",
            encryptedVerificationData
          }
        });
        anchorId = anchor.id;
      }
    );

    assert.ok(anchorId, "The submitted transaction must be persisted as an audit anchor.");
    assert.equal(published.transactionHash, submittedTransactionHash);
    assert.ok(published.blockNumber !== null);
    assert.ok(published.blockHash);

    const onChainBeforeReconcile = await readOnChainElectionCommitment(readerConfig, electionRef);
    assert.equal(onChainBeforeReconcile.exists, true);
    assert.equal(onChainBeforeReconcile.onChainCommitment.toLowerCase(), commitment.toLowerCase());

    const logs: string[] = [];
    const summary = await reconcilePendingAuditAnchors(readerConfig, {
      findPending: take => prisma.electionAuditAnchor.findMany({
        where: { status: { in: ["PENDING", "CONFIRMED"] }, transactionHash: { not: null } },
        orderBy: { updatedAt: "asc" },
        take,
        select: {
          id: true,
          status: true,
          electionRef: true,
          commitment: true,
          chainId: true,
          contractAddress: true,
          contractCodeHash: true,
          transactionHash: true,
          blockNumber: true,
          blockHash: true,
          confirmedAt: true,
          errorMessage: true
        }
      }),
      update: (id, data) => prisma.electionAuditAnchor.update({ where: { id }, data }),
      markRetry: (id, errorMessage) => prisma.electionAuditAnchor.update({ where: { id }, data: { errorMessage } }),
      reconcile: reconcileElectionAuditTransaction,
      log: message => logs.push(message)
    });

    assert.deepEqual(summary, {
      checked: 1,
      confirmed: 1,
      failed: 0,
      pending: 0,
      skipped: 0
    });
    assert.deepEqual(logs, []);

    const storedAnchor = await prisma.electionAuditAnchor.findUniqueOrThrow({
      where: { id: anchorId }
    });
    assert.equal(storedAnchor.status, "CONFIRMED");
    assert.equal(storedAnchor.transactionHash, submittedTransactionHash);
    assert.equal(storedAnchor.blockNumber, BigInt(published.blockNumber!));
    assert.equal(storedAnchor.blockHash?.toLowerCase(), published.blockHash!.toLowerCase());

    assert.ok(storedAnchor.confirmedAt instanceof Date);

    // A successful transaction unrelated to the registry must never confirm this anchor,
    // even though the expected commitment is already present in the registry state.
    const unrelatedProvider = new JsonRpcProvider(rpcUrl);
    try {
      const signer = new Wallet(privateKey, unrelatedProvider);
      const unrelatedTransaction = await signer.sendTransaction({
        to: signer.address,
        value: 0n
      });
      await unrelatedTransaction.wait();
      const unrelatedResult = await reconcileElectionAuditTransaction(
        readerConfig,
        electionRef,
        commitment,
        unrelatedTransaction.hash
      );
      assert.equal(unrelatedResult.status, "FAILED");
      assert.match(
        unrelatedResult.reason ?? "",
        /^AUDIT_TRANSACTION_TARGET_MISMATCH:/
      );
    } finally {
      unrelatedProvider.destroy();
    }

    // A successful call to the correct Registry is still invalid as an anchor
    // unless its receipt contains the expected CommitmentAnchored event.
    const eventMismatchProvider = new JsonRpcProvider(rpcUrl);
    try {
      const signer = new Wallet(privateKey, eventMismatchProvider);
      const registryInterface = new Interface(["function transferOwnership(address newOwner)"]);
      const ownershipTransaction = await signer.sendTransaction({
        to: contractAddress,
        data: registryInterface.encodeFunctionData("transferOwnership", [signer.address])
      });
      await ownershipTransaction.wait();
      const eventMismatchResult = await reconcileElectionAuditTransaction(
        readerConfig,
        electionRef,
        commitment,
        ownershipTransaction.hash
      );
      assert.equal(eventMismatchResult.status, "FAILED");
      assert.match(
        eventMismatchResult.reason ?? "",
        /^AUDIT_EVENT_MISMATCH:/
      );
    } finally {
      eventMismatchProvider.destroy();
    }

    // Exercise the real Express audit-anchor endpoint, not only publisher/worker functions.
    const studentToken = jwt.sign(
      { studentCode: student.studentCode, role: "STUDENT" },
      env.JWT_SECRET,
      { subject: student.id, expiresIn: "5m" }
    );
    const adminToken = jwt.sign(
      { studentCode: admin.studentCode, role: "ADMIN" },
      env.JWT_SECRET,
      { subject: admin.id, expiresIn: "5m" }
    );
    httpServer = createServer(app);
    await new Promise<void>((resolve, reject) => {
      httpServer!.once("error", reject);
      httpServer!.listen(0, "127.0.0.1", resolve);
    });
    const address = httpServer.address();
    assert.ok(address && typeof address !== "string");
    const anchorUrl = `http://127.0.0.1:${address.port}/api/elections/${election.id}/audit-anchor`;

    const anonymousResponse = await fetch(anchorUrl);
    assert.equal(anonymousResponse.status, 401);

    const studentResponse = await fetch(anchorUrl, {
      headers: { authorization: "Bearer " + studentToken }
    });
    assert.equal(studentResponse.status, 403);

    const adminResponse = await fetch(anchorUrl, {
      headers: { authorization: "Bearer " + adminToken }
    });
    assert.equal(adminResponse.status, 200);
    const adminBody = await adminResponse.json() as {
      data?: {
        status?: string;
        transactionHash?: string;
        encryptedVerificationData?: string;
      };
    };
    assert.equal(adminBody.data?.status, "CONFIRMED");
    assert.equal(adminBody.data?.transactionHash, submittedTransactionHash);
    assert.equal(adminBody.data?.encryptedVerificationData, undefined,
      "The HTTP response must not expose encrypted verification payload or its salt.");

    // Exercise the complete HTTP publication route against a CLOSED election with
    // a consistent empty snapshot (zero eligible voters, participations and ballots).
    const publishElection = await prisma.election.create({
      data: {
        title: "Audit HTTP Publication " + suffix,
        startAt: new Date("2030-01-01T00:00:00.000Z"),
        endAt: new Date("2030-01-02T00:00:00.000Z"),
        createdById: admin.id,
        status: "CLOSED"
      }
    });
    publishElectionId = publishElection.id;
    const publishUrl = `http://127.0.0.1:${address.port}/api/elections/${publishElection.id}/audit-anchor`;

    const anonymousPublishResponse = await fetch(publishUrl, { method: "POST" });
    assert.equal(anonymousPublishResponse.status, 401);

    const studentPublishResponse = await fetch(publishUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + studentToken }
    });
    assert.equal(studentPublishResponse.status, 403);

    const adminPublishResponse = await fetch(publishUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + adminToken }
    });
    assert.equal(adminPublishResponse.status, 200);
    const publishedBody = await adminPublishResponse.json() as {
      data?: { status?: string; transactionHash?: string; commitment?: string; encryptedVerificationData?: string };
    };
    assert.equal(publishedBody.data?.status, "CONFIRMED");
    assert.match(publishedBody.data?.transactionHash ?? "", /^0x[a-fA-F0-9]{64}$/);
    assert.match(publishedBody.data?.commitment ?? "", /^0x[a-fA-F0-9]{64}$/);
    assert.equal(publishedBody.data?.encryptedVerificationData, undefined);

    // Repeating the request must return the existing confirmed anchor, not publish
    // a second transaction or create a second database record.
    const repeatedPublishResponse = await fetch(publishUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + adminToken }
    });
    assert.equal(repeatedPublishResponse.status, 200);
    const repeatedBody = await repeatedPublishResponse.json() as {
      data?: { status?: string; transactionHash?: string };
    };
    assert.equal(repeatedBody.data?.status, "CONFIRMED");
    assert.equal(repeatedBody.data?.transactionHash, publishedBody.data?.transactionHash);
    assert.equal(await prisma.electionAuditAnchor.count({ where: { electionId: publishElection.id } }), 1);

    // Revert the disposable Hardhat chain to its pre-publication snapshot.
    // The persisted CONFIRMED anchor must be downgraded when its receipt disappears.
    const revertResponse = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "evm_revert", params: [snapshotBody.result], id: 2 })
    });
    assert.equal(revertResponse.status, 200);
    const revertBody = await revertResponse.json() as { result?: boolean };
    assert.equal(revertBody.result, true);

    // Mine a replacement block at the orphaned height to prove the canonical
    // chain has a different block hash, not merely a missing receipt.
    const replacementMineResponse = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", method: "evm_mine", params: [], id: 3 })
    });
    assert.equal(replacementMineResponse.status, 200);
    const canonicalBlockResponse = await fetch(rpcUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_getBlockByNumber",
        params: ["0x" + published.blockNumber!.toString(16), false],
        id: 4
      })
    });
    assert.equal(canonicalBlockResponse.status, 200);
    const canonicalBlockBody = await canonicalBlockResponse.json() as {
      result?: { hash?: string } | null;
    };
    assert.ok(canonicalBlockBody.result?.hash, "The replacement canonical block must exist.");
    assert.notEqual(
      canonicalBlockBody.result.hash.toLowerCase(),
      published.blockHash!.toLowerCase(),
      "The replacement block must have a different hash from the orphaned block."
    );

    const reorgSummary = await reconcilePendingAuditAnchors(readerConfig, {
      findPending: async () => [await prisma.electionAuditAnchor.findUniqueOrThrow({ where: { id: anchorId! } })],
      update: (id, data) => prisma.electionAuditAnchor.update({ where: { id }, data }),
      markRetry: (id, errorMessage) => prisma.electionAuditAnchor.update({ where: { id }, data: { errorMessage } }),
      reconcile: reconcileElectionAuditTransaction,
      log: message => logs.push(message)
    });
    assert.deepEqual(reorgSummary, {
      checked: 1,
      confirmed: 0,
      failed: 0,
      pending: 1,
      skipped: 0
    });
    const reorgedAnchor = await prisma.electionAuditAnchor.findUniqueOrThrow({ where: { id: anchorId } });
    assert.equal(reorgedAnchor.status, "PENDING");
    assert.equal(reorgedAnchor.blockNumber, null);
    assert.equal(reorgedAnchor.blockHash, null);
    assert.equal(reorgedAnchor.confirmedAt, null);
  } finally {
    if (httpServer) await new Promise<void>(resolve => httpServer!.close(() => resolve()));
    if (publishElectionId) await prisma.election.deleteMany({ where: { id: publishElectionId } });
    if (electionId) await prisma.election.deleteMany({ where: { id: electionId } });
    if (adminId) await prisma.student.deleteMany({ where: { id: adminId } });
    if (studentId) await prisma.student.deleteMany({ where: { id: studentId } });
    if (classId) await prisma.class.deleteMany({ where: { id: classId } });
    await prisma.$disconnect();
  }
});
