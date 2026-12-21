import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

const integrationEnabled = process.env.EVOTING_INTEGRATION_TEST === "1";

test("PostgreSQL enforces voting uniqueness, candidate ownership and transaction rollback", {
  skip: !integrationEnabled
}, async () => {
  const { prisma } = await import("../src/config/database.js");
  const suffix = randomUUID();
  const classCode = `IT-${suffix.slice(0, 8)}`;
  const studentCode = `IT${suffix.slice(0, 8)}`;
  const email = `it-${suffix}@example.test`;
  const createdElectionIds: string[] = [];
  let classId: string | undefined;
  let studentId: string | undefined;

  try {
    const schoolClass = await prisma.class.create({
      data: { code: classCode, name: "Integration Test Class" }
    });
    classId = schoolClass.id;

    const student = await prisma.student.create({
      data: {
        classId,
        studentCode,
        fullName: "Integration Test Student",
        email,
        passwordHash: "not-a-real-password-hash"
      }
    });
    studentId = student.id;

    const electionA = await prisma.election.create({
      data: {
        title: `Integration Election A ${suffix}`,
        startAt: new Date("2030-01-01T00:00:00.000Z"),
        endAt: new Date("2030-01-02T00:00:00.000Z"),
        createdById: student.id
      }
    });
    createdElectionIds.push(electionA.id);

    const electionB = await prisma.election.create({
      data: {
        title: `Integration Election B ${suffix}`,
        startAt: new Date("2030-01-01T00:00:00.000Z"),
        endAt: new Date("2030-01-02T00:00:00.000Z"),
        createdById: student.id
      }
    });
    createdElectionIds.push(electionB.id);

    const candidate = await prisma.candidate.create({
      data: {
        electionId: electionA.id,
        candidateCode: "CAND-IT",
        fullName: "Integration Candidate"
      }
    });

    await prisma.eligibility.create({
      data: { electionId: electionA.id, studentId: student.id }
    });
    await assert.rejects(
      prisma.eligibility.create({
        data: { electionId: electionA.id, studentId: student.id }
      }),
      error => typeof error === "object" && error !== null && "code" in error && error.code === "P2002"
    );

    await prisma.voteParticipation.create({
      data: { electionId: electionA.id, studentId: student.id }
    });
    await assert.rejects(
      prisma.voteParticipation.create({
        data: { electionId: electionA.id, studentId: student.id }
      }),
      error => typeof error === "object" && error !== null && "code" in error && error.code === "P2002"
    );

    await assert.rejects(
      prisma.ballot.create({
        data: { electionId: electionB.id, candidateId: candidate.id }
      })
    );

    const rollbackTitle = `Integration Rollback ${suffix}`;
    await assert.rejects(
      prisma.$transaction(async tx => {
        await tx.election.create({
          data: {
            title: rollbackTitle,
            startAt: new Date("2030-01-01T00:00:00.000Z"),
            endAt: new Date("2030-01-02T00:00:00.000Z"),
            createdById: student.id
          }
        });
        throw new Error("INTENTIONAL_INTEGRATION_ROLLBACK");
      }),
      /INTENTIONAL_INTEGRATION_ROLLBACK/
    );

    const rolledBack = await prisma.election.findFirst({
      where: { title: rollbackTitle }
    });
    assert.equal(rolledBack, null);
  } finally {
    if (createdElectionIds.length) {
      await prisma.election.deleteMany({
        where: { id: { in: createdElectionIds } }
      });
    }
    if (studentId) {
      await prisma.student.deleteMany({ where: { id: studentId } });
    }
    if (classId) {
      await prisma.class.deleteMany({ where: { id: classId } });
    }
    await prisma.$disconnect();
  }
});
