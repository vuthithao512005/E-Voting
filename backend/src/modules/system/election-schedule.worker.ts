import { prisma } from "../../config/database.js";
import { evaluateElectionRules, lockElectionRules } from "../rules/rule-engine.js";

const INTERVAL_MS = 15_000;
let timer: ReturnType<typeof setInterval> | null = null;
let running = false;

export async function processScheduledElections() {
  if (running) return;
  running = true;
  try {
    const now = new Date();
    const dueElections = await prisma.election.findMany({
      where: { status: "SCHEDULED", startAt: { lte: now } },
      select: { id: true },
      orderBy: { startAt: "asc" },
      take: 100
    });

    for (const { id } of dueElections) {
      try {
        const outcome = await prisma.$transaction(async (tx) => {
          await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${id}::uuid FOR UPDATE`;
          const election = await tx.election.findUnique({
            where: { id },
            select: {
              id: true, status: true, startAt: true, endAt: true,
              _count: { select: { candidates: true, eligibilities: true } }
            }
          });
          if (!election || election.status !== "SCHEDULED" || election.startAt > new Date()) {
            return "SKIPPED" as const;
          }

          // Cuoc bau cu het han truoc khi worker xu ly se duoc dong, khong mo bo phieu muon.
          if (election.endAt <= new Date()) {
            await tx.election.update({ where: { id }, data: { status: "CLOSED", statusChangeSource: "SCHEDULE_EXPIRED", statusChangedAt: new Date() } });
            return "EXPIRED" as const;
          }

          const ruleSetBeforeLock = await tx.electionRuleSet.findUnique({
            where: { electionId: id },
            select: { id: true, version: true, isLocked: true }
          });
          const wasAlreadyLocked = Boolean(ruleSetBeforeLock?.isLocked);
          await lockElectionRules(tx, id);
          const ruleCheck = await evaluateElectionRules(tx, id, "BEFORE_ELECTION_OPEN", {
            election: {
              candidateCount: election._count.candidates,
              eligibleVoterCount: election._count.eligibilities,
              durationHours: (election.endAt.getTime() - election.startAt.getTime()) / 3_600_000
            }
          });

          if (!ruleCheck.passed) {
            if (!wasAlreadyLocked) {
              const ruleSet = ruleSetBeforeLock || await tx.electionRuleSet.findUnique({
                where: { electionId: id }, select: { id: true, version: true }
              });
              if (ruleSet) {
                await tx.ruleVersion.deleteMany({ where: { ruleSetId: ruleSet.id, version: ruleSet.version } });
                await tx.electionRuleSet.update({
                  where: { id: ruleSet.id }, data: { isLocked: false, lockedAt: null }
                });
              }
            }
            return "RULES_FAILED" as const;
          }

          await tx.election.update({
            where: { id },
            data: {
              status: "OPEN",
              statusChangeSource: "SCHEDULE_OPEN",
              statusChangedAt: new Date(),
              eligibleVoterCountSnapshot: election._count.eligibilities
            }
          });
          return "OPENED" as const;
        }, { isolationLevel: "Serializable" });

        if (outcome === "OPENED") console.log(`[Lich bau cu] Da tu dong mo cuoc bau cu ${id}.`);
        if (outcome === "EXPIRED") console.warn(`[Lich bau cu] Cuoc bau cu ${id} da qua ca thoi gian bat dau va ket thuc, da dong ma khong mo.`);
        if (outcome === "RULES_FAILED") console.error(`[Lich bau cu] Cuoc bau cu ${id} chua dat Rules, van giu trang thai SCHEDULED.`);
      } catch (error) {
        console.error(`[Lich bau cu] Khong the xu ly cuoc bau cu ${id}:`, error);
      }
    }

    // Dong cac cuoc bau cu dang mo khi da den han ket thuc.
    const closed = await prisma.election.updateMany({
      where: { status: "OPEN", endAt: { lte: now } },
      data: { status: "CLOSED", statusChangeSource: "SCHEDULE_CLOSE", statusChangedAt: now }
    });
    if (closed.count > 0) console.log(`[Lich bau cu] Da tu dong dong ${closed.count} cuoc bau cu het han.`);
  } catch (error) {
    console.error("[Lich bau cu] Loi khi kiem tra lich:", error);
  } finally {
    running = false;
  }
}

export function startElectionScheduleWorker() {
  if (timer) return () => stopElectionScheduleWorker();
  void processScheduledElections();
  timer = setInterval(() => void processScheduledElections(), INTERVAL_MS);
  return () => stopElectionScheduleWorker();
}

function stopElectionScheduleWorker() {
  if (timer) clearInterval(timer);
  timer = null;
}
