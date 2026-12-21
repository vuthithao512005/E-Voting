import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import { createServer, type Server } from "node:http";
import jwt from "jsonwebtoken";
import { keccak256, toUtf8Bytes } from "ethers";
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
  } finally {
    if (httpServer) await new Promise<void>(resolve => httpServer!.close(() => resolve()));
    if (electionId) await prisma.election.deleteMany({ where: { id: electionId } });
    if (adminId) await prisma.student.deleteMany({ where: { id: adminId } });
    if (studentId) await prisma.student.deleteMany({ where: { id: studentId } });
    if (classId) await prisma.class.deleteMany({ where: { id: classId } });
    await prisma.$disconnect();
  }
});
