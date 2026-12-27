import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { createServer, type Server } from "node:http";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import app from "../src/app.js";
import { env } from "../src/config/env.js";
import { evaluateElectionRules, lockElectionRules } from "../src/modules/rules/rule-engine.js";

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
  const createdStudentIds: string[] = [];
  const createdClassIds: string[] = [];
  const createdRuleGroupIds: string[] = [];
  const createdRuleIds: string[] = [];
  let classId: string | undefined;
  let studentId: string | undefined;
  let httpServer: Server | undefined;
  let rollbackTriggerName: string | undefined;
  let rollbackFunctionName: string | undefined;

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
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(electionA.id);

    const electionB = await prisma.election.create({
      data: {
        title: `Integration Election B ${suffix}`,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(electionB.id);

    // A future scheduled election must remain scheduled until its start time arrives.
    const futureScheduledElection = await prisma.election.create({
      data: {
        title: `Future Scheduled Election ${suffix}`,
        startAt: new Date(Date.now() + 60_000),
        endAt: new Date(Date.now() + 60 * 60_000),
        status: "SCHEDULED",
        createdById: student.id
      }
    });
    createdElectionIds.push(futureScheduledElection.id);

    // Verify the real schedule worker closes overdue elections and never opens an expired scheduled election.
    const overdueScheduledElection = await prisma.election.create({
      data: {
        title: `Overdue Scheduled Election ${suffix}`,
        startAt: new Date(Date.now() - 120_000),
        endAt: new Date(Date.now() - 60_000),
        status: "SCHEDULED",
        createdById: student.id
      }
    });
    createdElectionIds.push(overdueScheduledElection.id);

    const overdueOpenElection = await prisma.election.create({
      data: {
        title: `Overdue Open Election ${suffix}`,
        startAt: new Date(Date.now() - 120_000),
        endAt: new Date(Date.now() - 60_000),
        status: "OPEN",
        createdById: student.id
      }
    });
    createdElectionIds.push(overdueOpenElection.id);

    const { processScheduledElections } = await import("../src/modules/system/election-schedule.worker.js");
    await processScheduledElections();

    const futureElectionAfterTick = await prisma.election.findUniqueOrThrow({
      where: { id: futureScheduledElection.id }
    });
    assert.equal(futureElectionAfterTick.status, "SCHEDULED",
      "A future scheduled election must not open before its start time.");

    const [closedScheduledElection, closedOpenElection] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: overdueScheduledElection.id } }),
      prisma.election.findUniqueOrThrow({ where: { id: overdueOpenElection.id } })
    ]);
    assert.equal(closedScheduledElection.status, "CLOSED",
      "A scheduled election that has already passed its end time must close without opening.");
    assert.equal(closedOpenElection.status, "CLOSED",
      "An open election must automatically close when its end time has passed.");

    // Verify the real schedule worker opens due elections only when BEFORE_ELECTION_OPEN rules pass.
    const scheduleSuffix = suffix.replace(/-/g, "").slice(0, 12).toUpperCase();
    const scheduledPassElection = await prisma.election.create({
      data: {
        title: `Scheduled Rules Pass ${suffix}`,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 60 * 60_000),
        status: "SCHEDULED",
        createdById: student.id
      }
    });
    createdElectionIds.push(scheduledPassElection.id);
    await prisma.candidate.create({
      data: {
        electionId: scheduledPassElection.id,
        candidateCode: "SCHED-PASS-" + scheduleSuffix,
        fullName: "Scheduled Pass Candidate"
      }
    });

    const scheduledPassRule = await prisma.rule.create({
      data: {
        code: "SCHEDPASS_" + scheduleSuffix,
        name: "Scheduled election requires a candidate",
        phase: "BEFORE_ELECTION_OPEN",
        failureMessage: "At least one candidate is required.",
        conditions: {
          create: [{ field: "election.candidateCount", operator: "GREATER_THAN", value: 0, conditionOrder: 0 }]
        }
      }
    });
    createdRuleIds.push(scheduledPassRule.id);
    const scheduledPassGroup = await prisma.ruleGroup.create({
      data: {
        name: "Scheduled pass group " + scheduleSuffix,
        phase: "BEFORE_ELECTION_OPEN",
        operator: "AND",
        items: { create: [{ ruleId: scheduledPassRule.id, executionOrder: 0 }] }
      }
    });
    createdRuleGroupIds.push(scheduledPassGroup.id);
    await prisma.electionRuleSet.create({
      data: { electionId: scheduledPassElection.id, openGroupId: scheduledPassGroup.id }
    });

    const scheduledFailElection = await prisma.election.create({
      data: {
        title: `Scheduled Rules Fail ${suffix}`,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 60 * 60_000),
        status: "SCHEDULED",
        createdById: student.id
      }
    });
    createdElectionIds.push(scheduledFailElection.id);
    const scheduledFailRule = await prisma.rule.create({
      data: {
        code: "SCHEDFAIL_" + scheduleSuffix,
        name: "Scheduled election requires more candidates",
        phase: "BEFORE_ELECTION_OPEN",
        failureMessage: "At least two candidates are required.",
        conditions: {
          create: [{ field: "election.candidateCount", operator: "GREATER_THAN_OR_EQUAL", value: 2, conditionOrder: 0 }]
        }
      }
    });
    createdRuleIds.push(scheduledFailRule.id);
    const scheduledFailGroup = await prisma.ruleGroup.create({
      data: {
        name: "Scheduled fail group " + scheduleSuffix,
        phase: "BEFORE_ELECTION_OPEN",
        operator: "AND",
        items: { create: [{ ruleId: scheduledFailRule.id, executionOrder: 0 }] }
      }
    });
    createdRuleGroupIds.push(scheduledFailGroup.id);
    await prisma.electionRuleSet.create({
      data: { electionId: scheduledFailElection.id, openGroupId: scheduledFailGroup.id }
    });

    await processScheduledElections();
    const [openedBySchedule, blockedBySchedule, passRuleSet, failRuleSet, passExecution, failExecution, passVersionCount, failVersionCount] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: scheduledPassElection.id } }),
      prisma.election.findUniqueOrThrow({ where: { id: scheduledFailElection.id } }),
      prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: scheduledPassElection.id } }),
      prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: scheduledFailElection.id } }),
      prisma.ruleExecution.findFirst({ where: { electionId: scheduledPassElection.id, phase: "BEFORE_ELECTION_OPEN" } }),
      prisma.ruleExecution.findFirst({ where: { electionId: scheduledFailElection.id, phase: "BEFORE_ELECTION_OPEN" } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: scheduledPassElection.id } } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: scheduledFailElection.id } } })
    ]);
    assert.equal(openedBySchedule.status, "OPEN", "A due scheduled election must open automatically when its rules pass.");
    assert.equal(passRuleSet.isLocked, true, "Rules must be locked after automatic opening.");
    assert.equal(passVersionCount, 1, "Automatic opening must preserve exactly one immutable rules snapshot.");
    assert.equal(passExecution?.passed, true, "The scheduled opening rule execution must be recorded as passed.");
    assert.equal(blockedBySchedule.status, "SCHEDULED", "A due election must remain scheduled when its rules fail.");
    assert.equal(failRuleSet.isLocked, false, "A failed scheduled opening must not leave rules locked.");
    assert.equal(failRuleSet.lockedAt, null);
    assert.equal(failVersionCount, 0, "A failed scheduled opening must remove the temporary rules snapshot.");
    assert.equal(failExecution?.passed, false, "The failed scheduled opening rule execution must be recorded.");

    // A subsequent worker tick must not reopen the election or duplicate its immutable snapshot/execution.
    await processScheduledElections();
    const [repeatedPassElection, repeatedPassExecutionCount, repeatedPassVersionCount] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: scheduledPassElection.id } }),
      prisma.ruleExecution.count({ where: { electionId: scheduledPassElection.id, phase: "BEFORE_ELECTION_OPEN" } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: scheduledPassElection.id } } })
    ]);
    assert.equal(repeatedPassElection.status, "OPEN");
    assert.equal(repeatedPassExecutionCount, 1, "Repeated worker ticks must not duplicate rule execution after opening.");
    assert.equal(repeatedPassVersionCount, 1, "Repeated worker ticks must preserve one immutable rules snapshot.");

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

    // Exercise the real Express vote endpoint against the ephemeral CI PostgreSQL database.
    const voteElection = await prisma.election.create({
      data: {
        title: `Concurrent Vote Integration ${suffix}`,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 60_000),
        status: "OPEN",
        createdById: student.id
      }
    });
    createdElectionIds.push(voteElection.id);
    const voteCandidate = await prisma.candidate.create({
      data: {
        electionId: voteElection.id,
        candidateCode: "CAND-CONCURRENT",
        fullName: "Concurrent Vote Candidate"
      }
    });
    await prisma.eligibility.create({
      data: { electionId: voteElection.id, studentId: student.id }
    });

    const token = jwt.sign(
      { studentCode: student.studentCode, role: "STUDENT" },
      env.JWT_SECRET,
      { subject: student.id, expiresIn: "5m" }
    );
    httpServer = createServer(app);
    await new Promise<void>((resolve, reject) => {
      httpServer!.once("error", reject);
      httpServer!.listen(0, "127.0.0.1", resolve);
    });
    const address = httpServer.address();

    assert.ok(address && typeof address !== "string");

    const originalPassword = "Integration-Old-Password-123";
    await prisma.student.update({
      where: { id: student.id },
      data: { passwordHash: await bcrypt.hash(originalPassword, 12) }
    });
    const profileResponse = await fetch(`http://127.0.0.1:${address.port}/api/auth/me/profile`, {
      method: "PATCH",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ fullName: "Updated Integration Student", email: `updated-${suffix}@example.test` })
    });
    assert.equal(profileResponse.status, 200);
    const profileBody = await profileResponse.json() as { user?: { fullName: string; email: string; studentCode: string; role: string } };
    assert.equal(profileBody.user?.fullName, "Updated Integration Student");
    assert.equal(profileBody.user?.email, `updated-${suffix}@example.test`);
    assert.equal(profileBody.user?.studentCode, studentCode);
    assert.equal(profileBody.user?.role, "STUDENT");

    const rejectedPasswordResponse = await fetch(`http://127.0.0.1:${address.port}/api/auth/me/password`, {
      method: "PATCH",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ currentPassword: "incorrect-password", newPassword: "Integration-New-Password-456" })
    });
    assert.equal(rejectedPasswordResponse.status, 400);

    const changedPassword = "Integration-New-Password-456";
    const passwordResponse = await fetch(`http://127.0.0.1:${address.port}/api/auth/me/password`, {
      method: "PATCH",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ currentPassword: originalPassword, newPassword: changedPassword })
    });
    assert.equal(passwordResponse.status, 200);
    const updatedStudent = await prisma.student.findUniqueOrThrow({ where: { id: student.id } });
    assert.equal(await bcrypt.compare(changedPassword, updatedStudent.passwordHash), true);
    assert.equal(await bcrypt.compare(originalPassword, updatedStudent.passwordHash), false);

    const unauthenticatedVerifyResponse = await fetch(`http://127.0.0.1:${address.port}/api/elections/${electionA.id}/audit-anchor/verify`);
    assert.equal(unauthenticatedVerifyResponse.status, 401);
    const unauthenticatedReconcileResponse = await fetch(`http://127.0.0.1:${address.port}/api/elections/${electionA.id}/audit-anchor/reconcile`, { method: "POST" });
    assert.equal(unauthenticatedReconcileResponse.status, 401);
    const studentVerifyResponse = await fetch(`http://127.0.0.1:${address.port}/api/elections/${electionA.id}/audit-anchor/verify`, {
      headers: { authorization: "Bearer " + token }
    });
    assert.equal(studentVerifyResponse.status, 403);
    const studentReconcileResponse = await fetch(`http://127.0.0.1:${address.port}/api/elections/${electionA.id}/audit-anchor/reconcile`, {
      method: "POST",
      headers: { authorization: "Bearer " + token }
    });
    assert.equal(studentReconcileResponse.status, 403);

    const studentElectionListResponse = await fetch("http://127.0.0.1:" + address.port + "/api/elections", {
      headers: { authorization: "Bearer " + token }
    });
    assert.equal(studentElectionListResponse.status, 200);
    const studentElectionListBody = await studentElectionListResponse.json() as {
      data?: Array<{ id: string; candidates: Array<{ id: string }> }>;
    };
    assert.ok(studentElectionListBody.data?.some(item => item.id === electionA.id));
    assert.equal(studentElectionListBody.data?.some(item => item.id === electionB.id), false,
      "Students must not receive elections for which they are not eligible.");
    assert.ok(studentElectionListBody.data?.find(item => item.id === electionA.id)?.candidates.some(item => item.id === candidate.id));

    const ineligibleElectionDetailResponse = await fetch(
      "http://127.0.0.1:" + address.port + "/api/elections/" + electionB.id,
      { headers: { authorization: "Bearer " + token } }
    );
    assert.equal(ineligibleElectionDetailResponse.status, 403);

    const voteUrl = "http://127.0.0.1:" + address.port + "/api/elections/" + voteElection.id + "/vote";
    const sendVote = () => fetch(voteUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ candidateId: voteCandidate.id })
    });

    const concurrentResponses = await Promise.all([sendVote(), sendVote()]);
    const statuses = concurrentResponses.map(response => response.status).sort((a, b) => a - b);
    assert.deepEqual(statuses, [201, 409]);
    const successfulResponse = concurrentResponses.find(response => response.status === 201)!;
    const successfulBody = await successfulResponse.json() as {
      data?: { receiptId?: string; createdAt?: string; ballotId?: string };
    };
    assert.ok(successfulBody.data?.receiptId);
    assert.equal(successfulBody.data?.ballotId, undefined);

    const [voteParticipationCount, voteBallotCount] = await Promise.all([
      prisma.voteParticipation.count({ where: { electionId: voteElection.id, studentId: student.id } }),
      prisma.ballot.count({ where: { electionId: voteElection.id } })
    ]);
    assert.equal(voteParticipationCount, 1);
    assert.equal(voteBallotCount, 1);

    const historyResponse = await fetch("http://127.0.0.1:" + address.port + "/api/elections/my/participations", {
      headers: { authorization: "Bearer " + token }
    });
    assert.equal(historyResponse.status, 200);
    const historyBody = await historyResponse.json() as {
      data?: Array<{ receiptId: string; createdAt: string; election: { id: string; title: string } }>;
    };
    assert.ok((historyBody.data?.length || 0) >= 1);
    const currentVoteHistory = historyBody.data?.find(item => item.election.id === voteElection.id);
    assert.ok(currentVoteHistory, "Voting history must include the election just voted in.");
    assert.ok(currentVoteHistory.receiptId);
    assert.equal(currentVoteHistory.election.title, voteElection.title);
    assert.ok(historyBody.data?.every(item => !("candidateId" in item)), "Voting history must not reveal the selected candidate.");

    // Reject votes before startAt even when the election status has already been set to OPEN.
    const upcomingElection = await prisma.election.create({
      data: {
        title: "Upcoming Boundary Integration " + suffix,
        startAt: new Date(Date.now() + 120_000),
        endAt: new Date(Date.now() + 240_000),
        status: "OPEN",
        createdById: student.id
      }
    });
    createdElectionIds.push(upcomingElection.id);
    const upcomingCandidate = await prisma.candidate.create({
      data: {
        electionId: upcomingElection.id,
        candidateCode: "CAND-UPCOMING",
        fullName: "Upcoming Boundary Candidate"
      }
    });
    await prisma.eligibility.create({
      data: { electionId: upcomingElection.id, studentId: student.id }
    });
    const upcomingVoteResponse = await fetch(
      "http://127.0.0.1:" + address.port + "/api/elections/" + upcomingElection.id + "/vote",
      {
        method: "POST",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ candidateId: upcomingCandidate.id })
      }
    );
    assert.equal(upcomingVoteResponse.status, 409, "Voting must be rejected before startAt.");
    assert.equal(await prisma.voteParticipation.count({ where: { electionId: upcomingElection.id } }), 0);
    assert.equal(await prisma.ballot.count({ where: { electionId: upcomingElection.id } }), 0);

    // A well-formed but unknown election ID must return 404 without creating vote records.
    const missingElectionResponse = await fetch(
      "http://127.0.0.1:" + address.port + "/api/elections/" + randomUUID() + "/vote",
      {
        method: "POST",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ candidateId: voteCandidate.id })
      }
    );
    assert.equal(missingElectionResponse.status, 404);

    const expiredElection = await prisma.election.create({
      data: {
        title: "Expired Boundary Integration " + suffix,
        startAt: new Date(Date.now() - 120_000),
        endAt: new Date(Date.now() - 1_000),
        status: "OPEN",
        createdById: student.id
      }
    });
    createdElectionIds.push(expiredElection.id);
    const expiredCandidate = await prisma.candidate.create({
      data: {
        electionId: expiredElection.id,
        candidateCode: "CAND-EXPIRED",
        fullName: "Expired Boundary Candidate"
      }
    });
    await prisma.eligibility.create({
      data: { electionId: expiredElection.id, studentId: student.id }
    });
    const expiredVoteResponse = await fetch(
      "http://127.0.0.1:" + address.port + "/api/elections/" + expiredElection.id + "/vote",
      {
        method: "POST",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ candidateId: expiredCandidate.id })
      }
    );
    assert.equal(expiredVoteResponse.status, 409, "Voting must be rejected once endAt has passed.");
    assert.equal(await prisma.voteParticipation.count({ where: { electionId: expiredElection.id } }), 0);
    assert.equal(await prisma.ballot.count({ where: { electionId: expiredElection.id } }), 0);

    // Reject malformed, cross-election, ineligible and administrator voting attempts without writes.
    const malformedVoteResponse = await fetch(voteUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ candidateId: "not-a-uuid" })
    });
    assert.equal(malformedVoteResponse.status, 400);

    const crossElectionCandidateResponse = await fetch(voteUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ candidateId: candidate.id })
    });
    assert.equal(crossElectionCandidateResponse.status, 400,
      "A candidate belonging to another election must not be accepted.");

    const adminStudent = await prisma.student.create({
      data: {
        studentCode: "ITADMIN" + suffix.replace(/-/g, "").slice(0, 8),
        fullName: "Integration Voting Administrator",
        email: "it-voting-admin-" + suffix + "@example.test",
        passwordHash: "not-a-real-password-hash",
        role: "ADMIN"
      },
      select: { id: true, studentCode: true }
    });
    createdStudentIds.push(adminStudent.id);
    const adminVoteToken = jwt.sign(
      { studentCode: adminStudent.studentCode, role: "ADMIN" },
      env.JWT_SECRET,
      { subject: adminStudent.id, expiresIn: "5m" }
    );
    const adminVoteResponse = await fetch(voteUrl, {
      method: "POST",
      headers: { authorization: "Bearer " + adminVoteToken, "content-type": "application/json" },
      body: JSON.stringify({ candidateId: voteCandidate.id })
    });
    assert.equal(adminVoteResponse.status, 403, "Administrator accounts must not cast student ballots.");

    const ineligibleElection = await prisma.election.create({
      data: {
        title: "Ineligible Voter Integration " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 60_000),
        status: "OPEN",
        createdById: student.id
      }
    });
    createdElectionIds.push(ineligibleElection.id);
    const ineligibleCandidate = await prisma.candidate.create({
      data: {
        electionId: ineligibleElection.id,
        candidateCode: "CAND-INELIGIBLE",
        fullName: "Ineligible Election Candidate"
      }
    });
    const ineligibleVoteResponse = await fetch(
      "http://127.0.0.1:" + address.port + "/api/elections/" + ineligibleElection.id + "/vote",
      {
        method: "POST",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ candidateId: ineligibleCandidate.id })
      }
    );
    assert.equal(ineligibleVoteResponse.status, 403, "A student without Eligibility must not vote.");
    assert.equal(await prisma.voteParticipation.count({ where: { electionId: ineligibleElection.id } }), 0);
    assert.equal(await prisma.ballot.count({ where: { electionId: ineligibleElection.id } }), 0);

    // A failure while inserting the anonymous ballot must roll back the participation receipt too.
    const rollbackVoteElection = await prisma.election.create({
      data: {
        title: "Vote Atomicity Rollback " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 60_000),
        status: "OPEN",
        createdById: student.id
      }
    });
    createdElectionIds.push(rollbackVoteElection.id);
    const rollbackVoteCandidate = await prisma.candidate.create({
      data: {
        electionId: rollbackVoteElection.id,
        candidateCode: "CAND-ROLLBACK",
        fullName: "Vote Rollback Candidate"
      }
    });
    await prisma.eligibility.create({
      data: { electionId: rollbackVoteElection.id, studentId: student.id }
    });

    let voteRollbackTriggerName = "it_fail_ballot_" + suffix.replace(/-/g, "");
    let voteRollbackFunctionName = "it_fail_ballot_fn_" + suffix.replace(/-/g, "");
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION "${voteRollbackFunctionName}"() RETURNS trigger LANGUAGE plpgsql AS 'BEGIN IF NEW."electionId" = ''${rollbackVoteElection.id}''::uuid THEN RAISE EXCEPTION ''INTENTIONAL_BALLOT_INSERT_FAILURE''; END IF; RETURN NEW; END;'`
    );
    await prisma.$executeRawUnsafe(
      `CREATE TRIGGER "${voteRollbackTriggerName}" BEFORE INSERT ON "Ballot" FOR EACH ROW EXECUTE FUNCTION "${voteRollbackFunctionName}"()`
    );
    try {
      const failedBallotResponse = await fetch(
        "http://127.0.0.1:" + address.port + "/api/elections/" + rollbackVoteElection.id + "/vote",
        {
          method: "POST",
          headers: { authorization: "Bearer " + token, "content-type": "application/json" },
          body: JSON.stringify({ candidateId: rollbackVoteCandidate.id })
        }
      );
      assert.equal(failedBallotResponse.status, 500);
      assert.equal(
        await prisma.voteParticipation.count({ where: { electionId: rollbackVoteElection.id, studentId: student.id } }),
        0,
        "A failed Ballot insert must roll back VoteParticipation."
      );
      assert.equal(
        await prisma.ballot.count({ where: { electionId: rollbackVoteElection.id } }),
        0,
        "A failed vote transaction must not leave a partial ballot."
      );
    } finally {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS "${voteRollbackTriggerName}" ON "Ballot"`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS "${voteRollbackFunctionName}"()`);
    }

    // Verify rule snapshot and execution persistence against PostgreSQL, not a mock.
    const persistedRule = await prisma.rule.create({
      data: {
        code: "IT_" + suffix.replace(/-/g, "").slice(0, 20),
        name: "Integration snapshot rule",
        phase: "BEFORE_ELECTION_OPEN",
        failureMessage: "Candidate count is too low.",
        conditions: {
          create: [{
            field: "election.candidateCount",
            operator: "GREATER_THAN",
            value: 2,
            conditionOrder: 0
          }]
        }
      }
    });
    createdRuleIds.push(persistedRule.id);
    const persistedGroup = await prisma.ruleGroup.create({
      data: {
        name: "Integration snapshot group",
        phase: "BEFORE_ELECTION_OPEN",
        operator: "AND",
        items: { create: [{ ruleId: persistedRule.id, executionOrder: 0 }] }
      }
    });
    createdRuleGroupIds.push(persistedGroup.id);
    await prisma.electionRuleSet.create({
      data: { electionId: electionA.id, openGroupId: persistedGroup.id }
    });

    await lockElectionRules(prisma, electionA.id);
    await prisma.ruleCondition.updateMany({
      where: { ruleId: persistedRule.id },
      data: { value: 999 }
    });
    await lockElectionRules(prisma, electionA.id);

    const ruleResult = await evaluateElectionRules(
      prisma,
      electionA.id,
      "BEFORE_ELECTION_OPEN",
      { election: { candidateCount: 3 } }
    );
    assert.equal(ruleResult.passed, true, "Evaluation must use the locked snapshot, not the edited live rule.");
    const ruleSet = await prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: electionA.id } });
    const [savedVersion, executionRows, versionCount] = await Promise.all([
      prisma.ruleVersion.findUnique({
        where: { ruleSetId_version: { ruleSetId: ruleSet.id, version: 1 } }
      }),
      prisma.ruleExecution.findMany({ where: { electionId: electionA.id, ruleId: persistedRule.id } }),
      prisma.ruleVersion.count({ where: { ruleSetId: ruleSet.id } })
    ]);
    assert.ok(savedVersion);
    const snapshot = savedVersion.snapshot as Record<string, any>;
    assert.equal(snapshot.BEFORE_ELECTION_OPEN.group.items[0].rule.conditions[0].value, 2);
    assert.equal(versionCount, 1, "Locking an already locked rule set must not create another version.");
    assert.equal(executionRows.length, 1);
    assert.equal(executionRows[0].passed, true);
    assert.deepEqual(executionRows[0].context, { election: { candidateCount: 3 } });
    // Exercise the election-opening API: a passing rule opens and locks; a failing rule blocks and unlocks.
    const openingAdminToken = jwt.sign(
      { studentCode: student.studentCode, role: "ADMIN" },
      env.JWT_SECRET,
      { subject: student.id, expiresIn: "5m" }
    );
    const apiBaseUrl = new URL(voteUrl).origin;
    // Use an election without votes to verify that an editable election can be updated.
    const editableElection = await prisma.election.create({
      data: {
        title: "Editable Integration Election " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(editableElection.id);
    // Verify that an administrator can update election information through the real API.
    const editElectionResponse = await fetch(apiBaseUrl + "/api/elections/" + editableElection.id, {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({
        title: "Integration Election A Updated " + suffix,
        description: "Updated through the administrator API",
        electionType: "CLASS",
        startAt: "2030-02-01T00:00:00.000Z",
        endAt: "2030-02-02T00:00:00.000Z"
      })
    });
    assert.equal(editElectionResponse.status, 200);
    const editedElection = await prisma.election.findUniqueOrThrow({ where: { id: editableElection.id } });
    assert.equal(editedElection.title, "Integration Election A Updated " + suffix);
    assert.equal(editedElection.description, "Updated through the administrator API");
    assert.equal(editedElection.electionType, "CLASS");
    assert.equal(editedElection.startAt.toISOString(), "2030-02-01T00:00:00.000Z");
    assert.equal(editedElection.endAt.toISOString(), "2030-02-02T00:00:00.000Z");

    const openingPassElection = await prisma.election.create({
      data: {
        title: "Opening Rules Pass " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(openingPassElection.id);
    await prisma.candidate.createMany({
      data: [1, 2, 3].map(index => ({
        electionId: openingPassElection.id,
        candidateCode: "PASS-" + index,
        fullName: "Opening Pass Candidate " + index
      }))
    });
    const openingPassRule = await prisma.rule.create({
      data: {
        code: "OPENPASS_" + suffix.replace(/-/g, "").slice(0, 12).toUpperCase(),
        name: "At least three candidates",
        phase: "BEFORE_ELECTION_OPEN",
        failureMessage: "Election needs at least three candidates.",
        conditions: { create: [{ field: "election.candidateCount", operator: "GREATER_THAN_OR_EQUAL", value: 3, conditionOrder: 0 }] }
      }
    });
    createdRuleIds.push(openingPassRule.id);
    const openingPassGroup = await prisma.ruleGroup.create({
      data: {
        name: "Opening pass group " + suffix,
        phase: "BEFORE_ELECTION_OPEN",
        operator: "AND",
        items: { create: [{ ruleId: openingPassRule.id, executionOrder: 0 }] }
      }
    });
    createdRuleGroupIds.push(openingPassGroup.id);
    await prisma.electionRuleSet.create({
      data: { electionId: openingPassElection.id, openGroupId: openingPassGroup.id }
    });
    const openingPassResponse = await fetch(apiBaseUrl + "/api/elections/" + openingPassElection.id + "/status", {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ status: "OPEN" })
    });
    assert.equal(openingPassResponse.status, 200);
    const [openedElection, openedRuleSet, openedVersionCount, openedExecutions] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: openingPassElection.id } }),
      prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: openingPassElection.id } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: openingPassElection.id } } }),
      prisma.ruleExecution.findMany({ where: { electionId: openingPassElection.id } })
    ]);
    assert.equal(openedElection.status, "OPEN");
    assert.equal(openedRuleSet.isLocked, true);
    assert.equal(openedVersionCount, 1);
    assert.equal(openedExecutions.length, 1);
    assert.equal(openedExecutions[0].passed, true);

    const openingFailElection = await prisma.election.create({
      data: {
        title: "Opening Rules Fail " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(openingFailElection.id);
    await prisma.candidate.create({
      data: { electionId: openingFailElection.id, candidateCode: "FAIL-1", fullName: "Opening Fail Candidate" }
    });
    const openingFailRule = await prisma.rule.create({
      data: {
        code: "OPENFAIL_" + suffix.replace(/-/g, "").slice(0, 12).toUpperCase(),
        name: "At least six candidates",
        phase: "BEFORE_ELECTION_OPEN",
        failureMessage: "Election needs at least six candidates.",
        conditions: { create: [{ field: "election.candidateCount", operator: "GREATER_THAN_OR_EQUAL", value: 6, conditionOrder: 0 }] }
      }
    });
    createdRuleIds.push(openingFailRule.id);
    const openingFailGroup = await prisma.ruleGroup.create({
      data: {
        name: "Opening fail group " + suffix,
        phase: "BEFORE_ELECTION_OPEN",
        operator: "AND",
        items: { create: [{ ruleId: openingFailRule.id, executionOrder: 0 }] }
      }
    });
    createdRuleGroupIds.push(openingFailGroup.id);
    await prisma.electionRuleSet.create({
      data: { electionId: openingFailElection.id, openGroupId: openingFailGroup.id }
    });
    const openingFailResponse = await fetch(apiBaseUrl + "/api/elections/" + openingFailElection.id + "/status", {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ status: "OPEN" })
    });
    assert.equal(openingFailResponse.status, 409);
    const [blockedElection, blockedRuleSet, blockedVersionCount, blockedExecutions] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: openingFailElection.id } }),
      prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: openingFailElection.id } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: openingFailElection.id } } }),
      prisma.ruleExecution.findMany({ where: { electionId: openingFailElection.id } })
    ]);
    assert.equal(blockedElection.status, "DRAFT");
    assert.equal(blockedRuleSet.isLocked, false);
    assert.equal(blockedVersionCount, 0);
    assert.equal(blockedExecutions.length, 1);
    assert.equal(blockedExecutions[0].passed, false);
    const closeDraftResponse = await fetch(apiBaseUrl + "/api/elections/" + openingFailElection.id + "/status", {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ status: "CLOSED" })
    });
    assert.equal(closeDraftResponse.status, 409);

    // A GLOBAL rule must apply even when this election has no custom rule group or rule version.
    const globalRuleElection = await prisma.election.create({
      data: {
        title: "Global Rule Integration " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(globalRuleElection.id);
    await prisma.candidate.create({
      data: { electionId: globalRuleElection.id, candidateCode: "GLOBAL-1", fullName: "Global Rule Candidate" }
    });
    const globalOpeningRule = await prisma.rule.create({
      data: {
        code: "GLOBAL_" + suffix.replace(/-/g, "").slice(0, 12).toUpperCase(),
        name: "Global minimum candidate count",
        phase: "BEFORE_ELECTION_OPEN",
        scope: "GLOBAL",
        failureMessage: "Global candidate count requirement failed.",
        conditions: { create: [{ field: "election.candidateCount", operator: "GREATER_THAN_OR_EQUAL", value: 2, conditionOrder: 0 }] }
      }
    });
    createdRuleIds.push(globalOpeningRule.id);
    const globalOpenResponse = await fetch(apiBaseUrl + "/api/elections/" + globalRuleElection.id + "/status", {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ status: "OPEN" })
    });
    assert.equal(globalOpenResponse.status, 409);
    const [globalBlockedElection, globalRuleSet, globalVersionCount, globalExecutions] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: globalRuleElection.id } }),
      prisma.electionRuleSet.findUnique({ where: { electionId: globalRuleElection.id } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: globalRuleElection.id } } }),
      prisma.ruleExecution.findMany({ where: { electionId: globalRuleElection.id } })
    ]);
    assert.equal(globalBlockedElection.status, "DRAFT");
    assert.ok(globalRuleSet, "Election creation provisions its default RuleSet.");
    assert.equal(globalVersionCount, 0);
    assert.ok(globalExecutions.some(item => item.ruleId === globalOpeningRule.id && !item.passed));

    // Soft delete retains the rule record and history; restore leaves it inactive.
    const softDeleteRule = await prisma.rule.create({
      data: {
        code: "SOFTDEL_" + suffix.replace(/-/g, "").slice(0, 10).toUpperCase(),
        name: "Soft delete integration rule",
        phase: "BEFORE_ELECTION_OPEN",
        scope: "GROUP_ONLY",
        failureMessage: "Soft delete test rule.",
        conditions: { create: [{ field: "election.candidateCount", operator: "GREATER_THAN", value: 0, conditionOrder: 0 }] }
      }
    });
    createdRuleIds.push(softDeleteRule.id);
    const softDeleteResponse = await fetch(apiBaseUrl + "/api/rules/" + softDeleteRule.id, {
      method: "DELETE",
      headers: { authorization: "Bearer " + openingAdminToken }
    });
    assert.equal(softDeleteResponse.status, 200);
    const deletedRule = await prisma.rule.findUniqueOrThrow({ where: { id: softDeleteRule.id } });
    assert.ok(deletedRule.deletedAt);
    assert.equal(deletedRule.isActive, false);
    const editDeletedRuleResponse = await fetch(apiBaseUrl + "/api/rules/" + softDeleteRule.id, {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ name: "Should not edit deleted rule" })
    });
    assert.equal(editDeletedRuleResponse.status, 409);
    const restoreRuleResponse = await fetch(apiBaseUrl + "/api/rules/" + softDeleteRule.id + "/restore", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken }
    });
    assert.equal(restoreRuleResponse.status, 200);
    const restoredRule = await prisma.rule.findUniqueOrThrow({ where: { id: softDeleteRule.id } });
    assert.equal(restoredRule.deletedAt, null);
    assert.equal(restoredRule.isActive, false);

    // Force a database error after Rules evaluation to prove the opening transaction rolls back all writes.
    const rollbackElection = await prisma.election.create({
      data: {
        title: "Opening Transaction Rollback " + suffix,
        startAt: new Date(Date.now() - 60_000),
        endAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        createdById: student.id
      }
    });
    createdElectionIds.push(rollbackElection.id);
    await prisma.candidate.createMany({ data: [
      { electionId: rollbackElection.id, candidateCode: "ROLLBACK-1", fullName: "Rollback Candidate One" },
      { electionId: rollbackElection.id, candidateCode: "ROLLBACK-2", fullName: "Rollback Candidate Two" }
    ] });
    const rollbackRule = await prisma.rule.create({
      data: {
        code: "OPENROLLBACK_" + suffix.replace(/-/g, "").slice(0, 10).toUpperCase(),
        name: "Rollback integration rule",
        phase: "BEFORE_ELECTION_OPEN",
        failureMessage: "A candidate is required.",
        conditions: { create: [{ field: "election.candidateCount", operator: "GREATER_THAN", value: 0, conditionOrder: 0 }] }
      }
    });
    createdRuleIds.push(rollbackRule.id);
    const rollbackGroup = await prisma.ruleGroup.create({
      data: {
        name: "Opening rollback group " + suffix,
        phase: "BEFORE_ELECTION_OPEN",
        operator: "AND",
        items: { create: [{ ruleId: rollbackRule.id, executionOrder: 0 }] }
      }
    });
    createdRuleGroupIds.push(rollbackGroup.id);
    await prisma.electionRuleSet.create({
      data: { electionId: rollbackElection.id, openGroupId: rollbackGroup.id }
    });
    const safeSuffix = suffix.replace(/-/g, "");
    rollbackTriggerName = "it_fail_open_" + safeSuffix;
    rollbackFunctionName = "it_fail_open_fn_" + safeSuffix;
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION "${rollbackFunctionName}"() RETURNS trigger LANGUAGE plpgsql AS 'BEGIN IF NEW."title" = ''Opening Transaction Rollback ${suffix}'' AND NEW."status" = ''OPEN'' THEN RAISE EXCEPTION ''INTENTIONAL_OPEN_TRANSACTION_ROLLBACK''; END IF; RETURN NEW; END;'`
    );
    await prisma.$executeRawUnsafe(
      `CREATE TRIGGER "${rollbackTriggerName}" BEFORE UPDATE OF "status" ON "Election" FOR EACH ROW EXECUTE FUNCTION "${rollbackFunctionName}"()`
    );
    const rollbackResponse = await fetch(apiBaseUrl + "/api/elections/" + rollbackElection.id + "/status", {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ status: "OPEN" })
    });
    assert.equal(rollbackResponse.status, 500);
    const [rolledBackOpeningElection, rolledBackOpeningRuleSet, rolledBackVersionCount, rolledBackExecutions] = await Promise.all([
      prisma.election.findUniqueOrThrow({ where: { id: rollbackElection.id } }),
      prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: rollbackElection.id } }),
      prisma.ruleVersion.count({ where: { ruleSet: { electionId: rollbackElection.id } } }),
      prisma.ruleExecution.count({ where: { electionId: rollbackElection.id } })
    ]);
    assert.equal(rolledBackOpeningElection.status, "DRAFT");
    assert.equal(rolledBackOpeningRuleSet.isLocked, false);
    assert.equal(rolledBackVersionCount, 0);
    assert.equal(rolledBackExecutions, 0);
    // Verify BEFORE_RESULT_PUBLICATION is evaluated from the snapshot after the election closes.
    const runResultScenario = async (label: "PASS" | "FAIL", submitVote: boolean) => {
      const resultElection = await prisma.election.create({
        data: {
          title: "Result Rules " + label + " " + suffix,
          startAt: new Date(Date.now() - 60_000),
          endAt: new Date(Date.now() + 60_000),
          createdById: student.id
        }
      });
      createdElectionIds.push(resultElection.id);
      const resultCandidate = await prisma.candidate.create({
        data: { electionId: resultElection.id, candidateCode: "RESULT-" + label, fullName: "Result Candidate " + label }
      });
      let removedEligibleStudentId: string | null = null;
      if (submitVote) {
        const extraEligibleStudent = await prisma.student.create({
          data: {
            studentCode: "EXTRA" + safeSuffix.slice(0, 8).toUpperCase(),
            fullName: "Extra Eligible Student",
            email: "extra-" + suffix + "@example.test",
            passwordHash: student.passwordHash
          }
        });
        createdStudentIds.push(extraEligibleStudent.id);
        removedEligibleStudentId = extraEligibleStudent.id;
        await prisma.eligibility.create({ data: { electionId: resultElection.id, studentId: extraEligibleStudent.id } });
      }
      const apiCandidateCreate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ candidateCode: "API-ADD-" + label, fullName: "API Candidate " + label })
      });
      assert.equal(apiCandidateCreate.status, 201);
      const apiCandidateBody = await apiCandidateCreate.json() as { data?: { candidate?: { id?: string }; id?: string } };
      const apiCandidateId = apiCandidateBody.data?.candidate?.id || apiCandidateBody.data?.id;
      assert.ok(apiCandidateId);
      const duplicateCandidateCreate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ candidateCode: ("result-" + label).toLowerCase(), fullName: "Duplicate Candidate" })
      });
      assert.equal(duplicateCandidateCreate.status, 409,
        "Candidate codes must be unique regardless of letter casing.");

      const duplicateCandidateUpdate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates/" + apiCandidateId, {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ candidateCode: ("result-" + label).toLowerCase() })
      });
      assert.equal(duplicateCandidateUpdate.status, 409,
        "Candidate updates must reject case-insensitive duplicate codes.");

      const apiCandidateUpdate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates/" + apiCandidateId, {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ fullName: "API Candidate Updated " + label })
      });
      assert.equal(apiCandidateUpdate.status, 200);
      const apiCandidateDelete = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates/" + apiCandidateId, {
        method: "DELETE",
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(apiCandidateDelete.status, 200);
      await prisma.candidate.create({
        data: { electionId: resultElection.id, candidateCode: "GLOBAL-SECOND-" + label, fullName: "Global Rule Candidate " + label }
      });

      const adminAccount = await prisma.student.create({
        data: {
          studentCode: "ITADMIN" + label + suffix.replace(/-/g, "").slice(0, 8),
          fullName: "Integration Admin Account",
          email: "it-admin-" + label.toLowerCase() + "-" + suffix + "@example.test",
          passwordHash: "not-a-real-password-hash",
          role: "ADMIN"
        },
        select: { id: true, studentCode: true }
      });
      createdStudentIds.push(adminAccount.id);
      const adminEligibilityResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/eligibility", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ studentCode: adminAccount.studentCode })
      });
      assert.equal(adminEligibilityResponse.status, 404, "An administrator account must not be added as an eligible voter.");
      assert.equal(await prisma.eligibility.count({ where: { electionId: resultElection.id, studentId: adminAccount.id } }), 0);

      const eligibilityCreate = () => fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/eligibility", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ studentCode: student.studentCode })
      });
      const eligibilityCreated = await eligibilityCreate();
      assert.equal(eligibilityCreated.status, 201);
      const eligibilityList = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/eligibility", {
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(eligibilityList.status, 200);
      const eligibilityBody = await eligibilityList.json() as { data?: Array<{ id: string }> };
      assert.ok(eligibilityBody.data?.some(item => item.id === student.id));
      const eligibilityDelete = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/eligibility/" + student.id, {
        method: "DELETE",
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(eligibilityDelete.status, 200);
      const eligibilityRestored = await eligibilityCreate();
      assert.equal(eligibilityRestored.status, 201);
      const resultOpenRule = await prisma.rule.create({
        data: {
          code: "RESOPEN" + label + "_" + safeSuffix.slice(0, 8).toUpperCase(),
          name: "At least one candidate " + label,
          phase: "BEFORE_ELECTION_OPEN",
          failureMessage: "At least one candidate is required.",
          conditions: { create: [{ field: "election.candidateCount", operator: "GREATER_THAN", value: 0, conditionOrder: 0 }] }
        }
      });
      createdRuleIds.push(resultOpenRule.id);
      const resultPublishRule = await prisma.rule.create({
        data: {
          code: "RESPUBLISH" + label + "_" + safeSuffix.slice(0, 8).toUpperCase(),
          name: "Turnout threshold " + label,
          phase: "BEFORE_RESULT_PUBLICATION",
          failureMessage: "Turnout must reach 50 percent.",
          conditions: { create: [{ field: "election.turnoutPercentage", operator: "GREATER_THAN_OR_EQUAL", value: 50, conditionOrder: 0 }] }
        }
      });
      createdRuleIds.push(resultPublishRule.id);
      const resultOpenGroup = await prisma.ruleGroup.create({
        data: {
          name: "Result scenario open " + label + " " + suffix,
          phase: "BEFORE_ELECTION_OPEN",
          operator: "AND",
          items: { create: [{ ruleId: resultOpenRule.id, executionOrder: 0 }] }
        }
      });
      createdRuleGroupIds.push(resultOpenGroup.id);
      const resultPublishGroup = await prisma.ruleGroup.create({
        data: {
          name: "Result scenario publish " + label + " " + suffix,
          phase: "BEFORE_RESULT_PUBLICATION",
          operator: "AND",
          items: { create: [{ ruleId: resultPublishRule.id, executionOrder: 0 }] }
        }
      });
      createdRuleGroupIds.push(resultPublishGroup.id);
      await prisma.electionRuleSet.create({
        data: { electionId: resultElection.id, openGroupId: resultOpenGroup.id, resultGroupId: resultPublishGroup.id }
      });
      const openResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/status", {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ status: "OPEN" })
      });
      assert.equal(openResponse.status, 200);
      const lockedCandidateCreate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ candidateCode: "LOCKED-" + label, fullName: "Should Not Be Added" })
      });
      assert.equal(lockedCandidateCreate.status, 409);
      const lockedCandidateUpdate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates/" + resultCandidate.id, {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ fullName: "Should Not Be Updated" })
      });
      assert.equal(lockedCandidateUpdate.status, 409);
      const lockedCandidateDelete = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates/" + resultCandidate.id, {
        method: "DELETE",
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(lockedCandidateDelete.status, 409);
      const lockedCandidateBulk = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/candidates/bulk", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ rows: [{ candidateCode: "LOCKED-BULK", fullName: "Should Not Be Imported" }] })
      });
      assert.equal(lockedCandidateBulk.status, 409);
      const lockedEligibilityCreate = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/eligibility", {
        method: "POST",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ studentCode: student.studentCode })
      });
      assert.equal(lockedEligibilityCreate.status, 409);
      const lockedEligibilityDelete = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/eligibility/" + student.id, {
        method: "DELETE",
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(lockedEligibilityDelete.status, 409);
      const lockedElectionDelete = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id, {
        method: "DELETE",
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(lockedElectionDelete.status, 409);
      const lockedStatusRewind = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/status", {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ status: "DRAFT" })
      });
      assert.equal(lockedStatusRewind.status, 409);
      if (submitVote) {
        const voteResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/vote", {
          method: "POST",
          headers: { authorization: "Bearer " + token, "content-type": "application/json" },
          body: JSON.stringify({ candidateId: resultCandidate.id })
        });
        assert.equal(voteResponse.status, 201);
      }
      const prematureDecision = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/result-decision", {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ decision: "RECOGNIZED" })
      });
      assert.equal(prematureDecision.status, 403, "A result decision must be rejected before the election is closed.");

      const closeResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/status", {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ status: "CLOSED" })
      });
      assert.equal(closeResponse.status, 200);
      if (removedEligibleStudentId) {
        const deleteEligibleStudent = await fetch(apiBaseUrl + "/api/students/" + removedEligibleStudentId, {
          method: "DELETE",
          headers: { authorization: "Bearer " + openingAdminToken }
        });
        assert.equal(deleteEligibleStudent.status, 200);
        assert.equal(await prisma.eligibility.count({ where: { electionId: resultElection.id } }), 1);
        assert.equal((await prisma.election.findUniqueOrThrow({ where: { id: resultElection.id } })).eligibleVoterCountSnapshot, 2);
      }
      const reopenResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/status", {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ status: "OPEN" })
      });
      assert.equal(reopenResponse.status, 409);
      const resultsResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/results", {
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(resultsResponse.status, 200);
      const studentResultsResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/results", {
        headers: { authorization: "Bearer " + token }
      });
      assert.equal(studentResultsResponse.status, 403);
      const anonymousResultsResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/results");
      assert.equal(anonymousResultsResponse.status, 401);

      const studentDecision = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/result-decision", {
        method: "PATCH",
        headers: { authorization: "Bearer " + token, "content-type": "application/json" },
        body: JSON.stringify({ decision: "RECOGNIZED" })
      });
      assert.equal(studentDecision.status, 403, "Students must not be allowed to decide election results.");

      const expectedDecision = submitVote ? "RECOGNIZED" : "REJECTED";
      const decisionResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/result-decision", {
        method: "PATCH",
        headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
        body: JSON.stringify({ decision: expectedDecision })
      });
      assert.equal(decisionResponse.status, 200);
      const decisionBody = await decisionResponse.json() as {
        data?: { resultDecision?: string; resultDecisionAt?: string | null; resultDecidedById?: string | null };
      };
      assert.equal(decisionBody.data?.resultDecision, expectedDecision);
      assert.ok(decisionBody.data?.resultDecisionAt);
      assert.ok(decisionBody.data?.resultDecidedById);

      const decidedElection = await prisma.election.findUniqueOrThrow({ where: { id: resultElection.id } });
      assert.equal(decidedElection.resultDecision, expectedDecision);
      assert.equal(decidedElection.resultDecidedById, openingAdminId);

      const decidedResultsResponse = await fetch(apiBaseUrl + "/api/elections/" + resultElection.id + "/results", {
        headers: { authorization: "Bearer " + openingAdminToken }
      });
      assert.equal(decidedResultsResponse.status, 200);
      const decidedResultsBody = await decidedResultsResponse.json() as { data?: { election?: { resultDecision?: string } } };
      assert.equal(decidedResultsBody.data?.election?.resultDecision, expectedDecision);

      const [resultRuleSet, resultVersion, resultExecution] = await Promise.all([
        prisma.electionRuleSet.findUniqueOrThrow({ where: { electionId: resultElection.id } }),
        prisma.ruleVersion.findFirst({ where: { ruleSet: { electionId: resultElection.id } }, orderBy: { version: "desc" } }),
        prisma.ruleExecution.findFirst({ where: { electionId: resultElection.id, phase: "BEFORE_RESULT_PUBLICATION" } })
      ]);
      assert.equal(resultRuleSet.isLocked, true);
      assert.ok(resultVersion);
      const resultSnapshot = resultVersion.snapshot as Record<string, any>;
      assert.ok(resultSnapshot.BEFORE_RESULT_PUBLICATION);
      assert.ok(resultExecution);
      assert.equal(resultExecution.passed, submitVote);
      if (submitVote) {
        const resultBody = await resultsResponse.json() as { data?: { summary?: { totalVotes?: number; eligibleCount?: number; turnoutPercentage?: number } } };
        assert.equal(resultBody.data?.summary?.totalVotes, 1);
        assert.equal(resultBody.data?.summary?.participationCount, 1);
        assert.equal(resultBody.data?.summary?.eligibleCount, 2);
        assert.equal(resultBody.data?.summary?.turnoutPercentage, 50);
        assert.equal((resultBody.data as any)?.participations, undefined);
        assert.equal(JSON.stringify(resultBody.data).includes(student.studentCode), false);
      }
    };
    await runResultScenario("PASS", true);
    await runResultScenario("FAIL", false);
    // Exercise student and class CRUD through the authenticated HTTP API.
    const apiClassResponse = await fetch(apiBaseUrl + "/api/classes", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ code: "API-" + safeSuffix.slice(0, 8).toUpperCase(), name: "API CRUD Class" })
    });
    assert.equal(apiClassResponse.status, 201);
    const apiClassBody = await apiClassResponse.json() as { data?: { id?: string; code?: string } };
    assert.ok(apiClassBody.data?.id);
    const apiClassId = apiClassBody.data.id;
    createdClassIds.push(apiClassId);
    const classListResponse = await fetch(apiBaseUrl + "/api/classes", {
      headers: { authorization: "Bearer " + openingAdminToken }
    });
    assert.equal(classListResponse.status, 200);
    const classListBody = await classListResponse.json() as { data?: Array<{ id: string }> };
    assert.ok(classListBody.data?.some(item => item.id === apiClassId));
    const classUpdateResponse = await fetch(apiBaseUrl + "/api/classes/" + apiClassId, {
      method: "PATCH",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ name: "API CRUD Class Updated" })
    });
    assert.equal(classUpdateResponse.status, 200);

    const apiStudentCode = "API" + safeSuffix.slice(0, 8).toUpperCase();
    const apiStudentEmail = "api-" + suffix + "@example.test";
    const apiStudentResponse = await fetch(apiBaseUrl + "/api/students", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({
        studentCode: apiStudentCode,
        fullName: "API CRUD Student",
        email: apiStudentEmail,
        password: "IntegrationPassword123!",
        classId: apiClassId
      })
    });
    assert.equal(apiStudentResponse.status, 201);
    const apiStudentBody = await apiStudentResponse.json() as { data?: { id?: string; studentCode?: string } };
    assert.ok(apiStudentBody.data?.id);
    const apiStudentId = apiStudentBody.data.id;
    createdStudentIds.push(apiStudentId);
    const studentListResponse = await fetch(apiBaseUrl + "/api/students", {
      headers: { authorization: "Bearer " + openingAdminToken }
    });
    assert.equal(studentListResponse.status, 200);
    const studentListBody = await studentListResponse.json() as { data?: Array<{ id: string }> };
    assert.ok(studentListBody.data?.some(item => item.id === apiStudentId));
    const studentUpdateResponse = await fetch(apiBaseUrl + "/api/students/" + apiStudentId, {
      method: "PUT",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({
        studentCode: apiStudentCode + "U",
        fullName: "API CRUD Student Updated",
        email: "updated-" + apiStudentEmail,
        classId: apiClassId
      })
    });
    assert.equal(studentUpdateResponse.status, 200);
    // Exercise all bulk-import HTTP endpoints against the real PostgreSQL database.
    // Bulk-import endpoints must be Admin-only and reject empty payloads without writes.
    const anonymousStudentBulk = await fetch(apiBaseUrl + "/api/students/bulk", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ rows: [{ studentCode: "UNAUTH", fullName: "Unauthorized Student", email: "unauth-" + suffix + "@example.test", password: "Password123!" }] })
    });
    assert.equal(anonymousStudentBulk.status, 401);
    const studentStudentBulk = await fetch(apiBaseUrl + "/api/students/bulk", {
      method: "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ rows: [{ studentCode: "FORBIDDEN", fullName: "Forbidden Student", email: "forbidden-" + suffix + "@example.test", password: "Password123!" }] })
    });
    assert.equal(studentStudentBulk.status, 403);
    const emptyStudentBulk = await fetch(apiBaseUrl + "/api/students/bulk", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ rows: [] })
    });
    assert.equal(emptyStudentBulk.status, 400);

    const bulkStudentCode = "BULK" + safeSuffix.slice(0, 8).toUpperCase();
    const bulkStudentResponse = await fetch(apiBaseUrl + "/api/students/bulk", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ rows: [
        { studentCode: bulkStudentCode, fullName: "Bulk Import Student", email: "bulk-" + suffix + "@example.test", password: "BulkPassword123!", classCode: classCode },
        { studentCode: bulkStudentCode.toLowerCase(), fullName: "Duplicate Bulk Student", email: "bulk-duplicate-" + suffix + "@example.test", password: "BulkPassword123!", classCode: classCode },
        { studentCode: "BULKINVALID" + safeSuffix.slice(0, 4), fullName: "Invalid Class Student", email: "bulk-invalid-" + suffix + "@example.test", password: "BulkPassword123!", classCode: "MISSING-" + safeSuffix.slice(0, 6) }
      ] })
    });
    assert.equal(bulkStudentResponse.status, 200);
    const bulkStudentBody = await bulkStudentResponse.json() as {
      summary?: { total: number; imported: number; failed: number };
      data?: Array<{ studentCode: string }>;
      errors?: Array<{ row: number; message: string }>;
    };
    assert.deepEqual(bulkStudentBody.summary, { total: 3, imported: 1, failed: 2 });
    assert.equal(bulkStudentBody.data?.[0]?.studentCode, bulkStudentCode);
    assert.deepEqual(bulkStudentBody.errors?.map(item => item.row), [3, 4]);
    const importedStudent = await prisma.student.findFirstOrThrow({ where: { studentCode: bulkStudentCode } });
    createdStudentIds.push(importedStudent.id);
    assert.equal(await bcrypt.compare("BulkPassword123!", importedStudent.passwordHash), true);

    const bulkElectionResponse = await fetch(apiBaseUrl + "/api/elections/bulk", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ rows: [
        { title: "Bulk Import Election " + suffix, description: "Valid bulk import row", startAt: "2031-01-01T08:00:00.000Z", endAt: "2031-01-02T08:00:00.000Z" },
        { title: "Invalid Bulk Election " + suffix, description: "End precedes start", startAt: "2031-01-02T08:00:00.000Z", endAt: "2031-01-01T08:00:00.000Z" }
      ] })
    });
    assert.equal(bulkElectionResponse.status, 200);
    const bulkElectionBody = await bulkElectionResponse.json() as {
      summary?: { total: number; imported: number; failed: number };
      data?: Array<{ id: string; title: string }>;
      errors?: Array<{ row: number; message: string }>;
    };
    assert.deepEqual(bulkElectionBody.summary, { total: 2, imported: 1, failed: 1 });
    assert.deepEqual(bulkElectionBody.errors?.map(item => item.row), [3]);
    const bulkElectionId = bulkElectionBody.data?.[0]?.id;
    assert.ok(bulkElectionId);
    createdElectionIds.push(bulkElectionId);

    const bulkCandidateResponse = await fetch(apiBaseUrl + "/api/elections/" + bulkElectionId + "/candidates/bulk", {
      method: "POST",
      headers: { authorization: "Bearer " + openingAdminToken, "content-type": "application/json" },
      body: JSON.stringify({ rows: [
        { candidateCode: "BULK-CAND-1", fullName: "Bulk Candidate One", manifesto: "Valid candidate" },
        { candidateCode: "bulk-cand-1", fullName: "Duplicate Candidate", manifesto: "Duplicate code with different case" },
        { candidateCode: "BULK-CAND-2", fullName: "Bulk Candidate Two", manifesto: "" }
      ] })
    });
    assert.equal(bulkCandidateResponse.status, 200);
    const bulkCandidateBody = await bulkCandidateResponse.json() as {
      summary?: { total: number; imported: number; failed: number };
      data?: Array<{ candidateCode: string }>;
      errors?: Array<{ row: number; message: string }>;
    };
    assert.deepEqual(bulkCandidateBody.summary, { total: 3, imported: 2, failed: 1 });
    assert.deepEqual(bulkCandidateBody.data?.map(item => item.candidateCode), ["BULK-CAND-1", "BULK-CAND-2"]);
    assert.deepEqual(bulkCandidateBody.errors?.map(item => item.row), [3]);

    const studentDeleteResponse = await fetch(apiBaseUrl + "/api/students/" + apiStudentId, {
      method: "DELETE",
      headers: { authorization: "Bearer " + openingAdminToken }
    });
    assert.equal(studentDeleteResponse.status, 200);
    assert.equal(await prisma.student.count({ where: { id: apiStudentId } }), 0);
    const classDeleteResponse = await fetch(apiBaseUrl + "/api/classes/" + apiClassId, {
      method: "DELETE",
      headers: { authorization: "Bearer " + openingAdminToken }
    });
    assert.equal(classDeleteResponse.status, 200);
    assert.equal(await prisma.class.count({ where: { id: apiClassId } }), 0);
  } finally {
    if (rollbackTriggerName) {
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS "${rollbackTriggerName}" ON "Election"`);
    }
    if (rollbackFunctionName) {
      await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS "${rollbackFunctionName}"()`);
    }
    if (createdStudentIds.length) {
      await prisma.student.deleteMany({ where: { id: { in: createdStudentIds } } });
    }
    if (createdClassIds.length) {
      await prisma.class.deleteMany({ where: { id: { in: createdClassIds } } });
    }
    if (createdRuleGroupIds.length) {
      await prisma.ruleGroup.deleteMany({ where: { id: { in: createdRuleGroupIds } } });
    }
    if (createdRuleIds.length) {
      await prisma.rule.deleteMany({ where: { id: { in: createdRuleIds } } });
    }
    if (httpServer?.listening) {
      await new Promise<void>((resolve, reject) => {
        httpServer!.close(error => error ? reject(error) : resolve());
      });
    }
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
