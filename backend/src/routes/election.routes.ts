import { Router } from "express";
import { createHash } from "node:crypto";
import { hexlify } from "ethers";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { env, isAuditPublisherConfigured, isAuditVerificationConfigured } from "../config/env.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
import { evaluateElectionRules, lockElectionRules } from "../modules/rules/rule-engine.js";
import { canonicalJson, createAuditCommitment, createAuditSalt, createElectionReference, decryptVerificationPayload, encryptVerificationPayload, verifyAuditCommitment } from "../modules/audit/audit-commitment.js";
import { publishElectionCommitment, readOnChainElectionCommitment, reconcileElectionAuditTransaction } from "../modules/audit/audit-publisher.js";
import { runVoteSimulation } from "../modules/simulation/vote-simulation.js";

const router = Router();


function buildVoteTimeline(
  rows: Array<{ candidateId: string; createdAt: Date }>,
  candidateIds: string[],
  startAt: Date
) {
  const totals = new Map(candidateIds.map(id => [id, 0]));
  const timeline: Array<{ at: string; votes: Record<string, number> }> = [{
    at: startAt.toISOString(),
    votes: Object.fromEntries(totals)
  }];

  // Mỗi phiếu là một mốc riêng theo createdAt; không gom theo phút vì sẽ làm đường biểu đồ nhảy bậc.
  for (const row of [...rows].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())) {
    totals.set(row.candidateId, (totals.get(row.candidateId) ?? 0) + 1);
    timeline.push({
      at: row.createdAt.toISOString(),
      votes: Object.fromEntries(totals)
    });
  }
  return timeline;
}

function getElectionId(req: import("express").Request): string | null {
  const id = req.params.id;
  return typeof id === "string" && z.string().uuid().safeParse(id).success ? id : null;
}

async function refreshScheduledElectionRules(electionId: string) {
  return prisma.$transaction(async tx => {
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: {
        id: true, status: true, startAt: true, endAt: true,
        _count: { select: { candidates: true, eligibilities: true } }
      }
    });
    if (!election || election.status !== "SCHEDULED") return null;
    return evaluateElectionRules(tx, electionId, "BEFORE_ELECTION_OPEN", {
      election: {
        candidateCount: election._count.candidates,
        eligibleVoterCount: election._count.eligibilities,
        durationHours: (election.endAt.getTime() - election.startAt.getTime()) / 3_600_000
      }
    });
  }, { isolationLevel: "Serializable" });
}

const electionSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(5000).optional(),
  electionType: z.enum(["CLASS", "YOUTH_UNION", "STUDENT_ASSOCIATION", "UNIVERSITY", "CLUB", "OTHER"]).optional(),
  startAt: z.string().datetime({ offset: true }),
  endAt: z.string().datetime({ offset: true }),
  candidates: z.array(z.object({
    candidateCode: z.string().trim().min(1).max(30),
    fullName: z.string().trim().min(2).max(120),
    manifesto: z.string().trim().max(2000).optional()
  })).max(500).optional(),
  eligibleStudentIds: z.array(z.string().uuid()).max(10000).optional()
});

router.get("/", authenticate, async (req, res) => {
  if (req.user!.role === "STUDENT") {
    const elections = await prisma.election.findMany({
      where: { eligibilities: { some: { studentId: req.user!.id } } },
      include: {
        candidates: { select: { id: true, candidateCode: true, fullName: true, manifesto: true } },
        eligibilities: { where: { studentId: req.user!.id }, select: { id: true } },
        participations: { where: { studentId: req.user!.id }, select: { id: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return res.json({
      data: elections.map(({ eligibilities, participations, ...election }) => ({
        ...election,
        voteStatus: { eligible: eligibilities.length > 0, hasVoted: participations.length > 0 }
      }))
    });
  }

  const elections = await prisma.election.findMany({
    include: {
      candidates: true,
      _count: { select: { eligibilities: true, ballots: true, participations: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return res.json({ data: elections });
});

router.get("/:id", authenticate, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const election = await prisma.election.findUnique({
    where: { id: electionId },
    include: { candidates: true }
  });

  if (!election) return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
  if (req.user!.role === "STUDENT") {
    const eligibility = await prisma.eligibility.findUnique({
      where: { electionId_studentId: { electionId, studentId: req.user!.id } },
      select: { id: true }
    });
    if (!eligibility) return res.status(403).json({ message: "Ban khong co quyen xem cuoc bau cu nay." });
  }
  res.json({ data: election });
});

router.post("/", authenticate, requireAdmin, async (req, res) => {
  const parsed = electionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Du lieu cuoc bau cu khong hop le.", errors: parsed.error.flatten() });
  }

  const startAt = new Date(parsed.data.startAt);
  const endAt = new Date(parsed.data.endAt);

  if (endAt <= startAt) {
    return res.status(400).json({ message: "Thoi gian ket thuc phai sau thoi gian bat dau." });
  }

  const { candidates = [], eligibleStudentIds = [], ...electionData } = parsed.data;
  const candidateCodes = candidates.map(item => item.candidateCode.trim().toLocaleLowerCase("en-US"));
  if (new Set(candidateCodes).size !== candidateCodes.length) {
    return res.status(409).json({ message: "Ma ung vien bi trung trong danh sach." });
  }
  if (new Set(eligibleStudentIds).size !== eligibleStudentIds.length) {
    return res.status(409).json({ message: "Danh sach sinh vien duoc phep bo phieu co ID bi trung." });
  }

  const created = await prisma.$transaction(async (tx) => {
    if (eligibleStudentIds.length) {
      const validStudents = await tx.student.count({
        where: { id: { in: eligibleStudentIds }, role: "STUDENT" }
      });
      if (validStudents !== eligibleStudentIds.length) {
        throw new Error("ELIGIBLE_STUDENT_INVALID");
      }
    }
    const election = await tx.election.create({
      data: {
        title: electionData.title,
        description: electionData.description,
        electionType: electionData.electionType ?? "OTHER",
        startAt,
        endAt,
        createdById: req.user!.id
      }
    });
    if (candidates.length) {
      await tx.candidate.createMany({
        data: candidates.map(item => ({ ...item, electionId: election.id }))
      });
    }
    if (eligibleStudentIds.length) {
      await tx.eligibility.createMany({
        data: eligibleStudentIds.map(studentId => ({ electionId: election.id, studentId }))
      });
    }
    return tx.election.findUnique({
      where: { id: election.id },
      include: { candidates: true, _count: { select: { eligibilities: true } } }
    });
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "ELIGIBLE_STUDENT_INVALID") {
      return null;
    }
    throw error;
  });

  if (!created) {
    return res.status(400).json({ message: "Danh sach co sinh vien khong ton tai hoac khong phai tai khoan sinh vien." });
  }
  res.status(201).json({ message: "Tao cuoc bau cu, ung vien va danh sach cu tri thanh cong.", data: created });
});

router.post("/bulk", authenticate, requireAdmin, async (req, res) => {
  const bulkElectionSchema = z.object({
    title: z.string().trim().min(3).max(200),
    description: z.string().trim().max(5000).optional(),
    electionType: z.enum(["CLASS", "YOUTH_UNION", "STUDENT_ASSOCIATION", "UNIVERSITY", "CLUB", "OTHER"]).optional().default("OTHER"),
    startAt: z.string().datetime({ offset: true }),
    endAt: z.string().datetime({ offset: true })
  });
  const rows = z.array(z.unknown()).max(200).safeParse(req.body?.rows);
  if (!rows.success || rows.data.length === 0) return res.status(400).json({ message: "File CSV phai co tu 1 den 200 dong du lieu." });
  const errors: Array<{ row: number; message: string }> = [];
  const created: Array<{ id: string; title: string }> = [];
  for (let index = 0; index < rows.data.length; index++) {
    const parsed = bulkElectionSchema.safeParse(rows.data[index]);
    if (!parsed.success) { errors.push({ row: index + 2, message: "Tieu de, thoi gian bat dau hoac ket thuc khong hop le." }); continue; }
    const startAt = new Date(parsed.data.startAt), endAt = new Date(parsed.data.endAt);
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt) { errors.push({ row: index + 2, message: "Thoi gian phai dung ISO 8601 co mui gio va ket thuc sau bat dau." }); continue; }
    try {
      const election = await prisma.election.create({ data: { title: parsed.data.title.trim(), description: parsed.data.description?.trim() || null, electionType: parsed.data.electionType, startAt, endAt, createdById: req.user!.id }, select: { id: true, title: true } });
      created.push(election);
    } catch { errors.push({ row: index + 2, message: "Khong the tao cuoc bau cu tu dong nay." }); }
  }
  return res.json({ message: "Da xu ly file CSV.", summary: { total: rows.data.length, imported: created.length, failed: errors.length }, data: created, errors });
});

router.post("/:id/candidates/bulk", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });
  const rows = z.array(z.unknown()).max(300).safeParse(req.body?.rows);
  if (!rows.success || rows.data.length === 0) return res.status(400).json({ message: "File CSV phai co tu 1 den 300 dong du lieu." });
  const errors: Array<{ row: number; message: string }> = [];
  const created: Array<{ candidateCode: string; fullName: string }> = [];
  const seen = new Set<string>();
  const election = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const current = await tx.election.findUnique({ where: { id: electionId }, select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } } });
    if (!current) return "NOT_FOUND" as const;
    if (current.status === "OPEN" || current.status === "CLOSED" || current._count.ballots > 0 || current._count.participations > 0) return "LOCKED" as const;
    for (let index = 0; index < rows.data.length; index++) {
      const parsed = z.object({ candidateCode: z.string().trim().min(1), fullName: z.string().trim().min(2), manifesto: z.string().optional() }).safeParse(rows.data[index]);
      if (!parsed.success) { errors.push({ row: index + 2, message: "Ma ung vien hoac ho ten khong hop le." }); continue; }
      const code = parsed.data.candidateCode;
      if (seen.has(code.toLowerCase())) { errors.push({ row: index + 2, message: "Ma ung vien bi trung trong file CSV." }); continue; }
      seen.add(code.toLowerCase());
      const duplicate = await tx.candidate.findFirst({ where: { electionId, candidateCode: { equals: code, mode: "insensitive" } }, select: { id: true } });
      if (duplicate) { errors.push({ row: index + 2, message: "Ma ung vien da ton tai trong cuoc bau cu." }); continue; }
      const candidate = await tx.candidate.create({ data: { electionId, ...parsed.data }, select: { candidateCode: true, fullName: true } });
      created.push(candidate);
    }
    return "DONE" as const;
  });
  if (election === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
  if (election === "LOCKED") return res.status(409).json({ message: "Cuoc bau cu da mo/dong hoac da co phieu, khong the nhap ung vien." });
  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  return res.json({ message: "Da xu ly file CSV.", summary: { total: rows.data.length, imported: created.length, failed: errors.length }, data: created, errors, ...(scheduleRuleCheck ? { scheduleRuleCheck } : {}) });
});

router.patch("/:id", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const schema = z.object({
    title: z.string().trim().min(3).max(200).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    electionType: z.enum(["CLASS", "YOUTH_UNION", "STUDENT_ASSOCIATION", "UNIVERSITY", "CLUB", "OTHER"]).optional(),
      startAt: z.string().datetime({ offset: true }).optional(),
    endAt: z.string().datetime({ offset: true }).optional()
  }).refine(data => Object.keys(data).length > 0, { message: "Cần cung cấp thông tin cần cập nhật." });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Thông tin cuộc bầu cử không hợp lệ.", errors: parsed.error.flatten() });
  const result = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const current = await tx.election.findUnique({ where: { id: electionId }, select: { id: true, status: true, startAt: true, endAt: true, _count: { select: { ballots: true, participations: true } } } });
    if (!current) return { error: "NOT_FOUND" as const };
    if (current.status === "OPEN" || current.status === "CLOSED" || current._count.ballots > 0 || current._count.participations > 0) return { error: "LOCKED" as const };
    const startAt = parsed.data.startAt ? new Date(parsed.data.startAt) : current.startAt;
    const endAt = parsed.data.endAt ? new Date(parsed.data.endAt) : current.endAt;
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime()) || endAt <= startAt) return { error: "INVALID_TIME" as const };
    const election = await tx.election.update({ where: { id: electionId }, data: {
      ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description || null } : {}),
      ...(parsed.data.electionType !== undefined ? { electionType: parsed.data.electionType } : {}),
      ...(parsed.data.startAt !== undefined ? { startAt } : {}),
      ...(parsed.data.endAt !== undefined ? { endAt } : {})
    }});
    return { election };
  }, { isolationLevel: "ReadCommitted" });
  if ("error" in result) {
    if (result.error === "NOT_FOUND") return res.status(404).json({ message: "Không tìm thấy cuộc bầu cử." });
    if (result.error === "INVALID_TIME") return res.status(400).json({ message: "Thời gian kết thúc phải sau thời gian bắt đầu." });
    return res.status(409).json({ message: "Không thể chỉnh sửa cuộc bầu cử đã mở/đóng hoặc đã phát sinh lượt bỏ phiếu." });
  }
  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  return res.json({
    message: "Cập nhật thông tin cuộc bầu cử thành công.",
    data: result.election,
    ...(scheduleRuleCheck ? { scheduleRuleCheck } : {})
  });
});

router.patch("/:id/status", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const schema = z.object({
    status: z.enum(["DRAFT", "SCHEDULED", "OPEN", "CLOSED"])
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Trang thai khong hop le." });

  const election = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const current = await tx.election.findUnique({
      where: { id: electionId },
      select: {
        id: true,
        status: true,
        eligibleVoterCountSnapshot: true,
        startAt: true,
        endAt: true,
        _count: {
          select: {
            candidates: true,
            eligibilities: true,
            ballots: true,
            participations: true
          }
        }
      }
    });
    if (!current) return { error: "NOT_FOUND" as const };
    if (current.status === "CLOSED" && parsed.data.status !== "CLOSED") {
      return { error: "CLOSED_LOCKED" as const };
    }
    if (current.status === "OPEN" && parsed.data.status !== "OPEN" && parsed.data.status !== "CLOSED") {
      return { error: "OPEN_LOCKED" as const };
    }
    if (parsed.data.status === "CLOSED" && current.status !== "OPEN" && current.status !== "CLOSED") {
      return { error: "NOT_OPEN" as const };
    }
    if ((current._count.ballots > 0 || current._count.participations > 0) &&
        parsed.data.status !== current.status && parsed.data.status !== "CLOSED") {
      return { error: "HAS_VOTES" as const };
    }

    if (parsed.data.status === "OPEN" && current.status !== "OPEN") {
      const now = new Date();
      if (now < current.startAt || now >= current.endAt) {
        return { error: "OUTSIDE_SCHEDULE" as const };
      }
      const ruleSetBeforeLock = await tx.electionRuleSet.findUnique({
        where: { electionId },
        select: { id: true, version: true, isLocked: true }
      });
      const wasAlreadyLocked = Boolean(ruleSetBeforeLock?.isLocked);

      await lockElectionRules(tx, electionId);
      const ruleCheck = await evaluateElectionRules(tx, electionId, "BEFORE_ELECTION_OPEN", {
        election: {
          candidateCount: current._count.candidates,
          eligibleVoterCount: current._count.eligibilities,
          durationHours: (current.endAt.getTime() - current.startAt.getTime()) / 3_600_000
        }
      });

      if (!ruleCheck.passed) {
        if (!wasAlreadyLocked) {
          const ruleSetToUnlock = ruleSetBeforeLock || await tx.electionRuleSet.findUnique({
            where: { electionId },
            select: { id: true, version: true }
          });
          if (ruleSetToUnlock) {
            await tx.ruleVersion.deleteMany({
              where: {
                ruleSetId: ruleSetToUnlock.id,
                version: ruleSetToUnlock.version
              }
            });
            await tx.electionRuleSet.update({
              where: { id: ruleSetToUnlock.id },
              data: { isLocked: false, lockedAt: null }
            });
          }
        }
        return { error: "RULES_FAILED" as const, ruleResults: ruleCheck.evaluations };
      }
    }

    // Khi admin lưu trạng thái Đã lên lịch, kiểm tra Rules ngay trong cùng giao dịch.
    // Không khóa bộ luật ở bước này; worker chỉ khóa snapshot khi thực sự mở bầu cử.
    let scheduleRuleCheck: Awaited<ReturnType<typeof evaluateElectionRules>> | null = null;
    if (parsed.data.status === "SCHEDULED") {
      scheduleRuleCheck = await evaluateElectionRules(tx, electionId, "BEFORE_ELECTION_OPEN", {
        election: {
          candidateCount: current._count.candidates,
          eligibleVoterCount: current._count.eligibilities,
          durationHours: (current.endAt.getTime() - current.startAt.getTime()) / 3_600_000
        }
      });
    }

    const updated = await tx.election.update({
      where: { id: electionId },
      data: {
        status: parsed.data.status,
        ...(parsed.data.status !== current.status
          ? { statusChangeSource: "ADMIN", statusChangedAt: new Date() }
          : {}),
        ...(parsed.data.status === "OPEN" && current.status !== "OPEN"
          ? { eligibleVoterCountSnapshot: current._count.eligibilities }
          : {})
      }
    });
    return { election: updated, scheduleRuleCheck };
  }, { isolationLevel: "Serializable" });

  if ("error" in election) {
    if (election.error === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
    if (election.error === "CLOSED_LOCKED") return res.status(409).json({ message: "Cuoc bau cu da dong khong the mo lai." });
    if (election.error === "OPEN_LOCKED") return res.status(409).json({ message: "Cuoc bau cu da mo; chi duoc phep dong, khong the quay lai trang thai truoc khi mo." });
    if (election.error === "NOT_OPEN") return res.status(409).json({ message: "Chi co the dong cuoc bau cu sau khi da mo." });
    if (election.error === "OUTSIDE_SCHEDULE") return res.status(409).json({ message: "Chi co the mo cuoc bau cu trong khoang thoi gian da thiet lap." });
    if (election.error === "RULES_FAILED") {
      return res.status(409).json({
        message: "Khong the mo cuoc bau cu vi co luat dong chua duoc dap ung.",
        ruleResults: election.ruleResults
      });
    }
    return res.status(409).json({ message: "Cuoc bau cu da co phieu, khong the thay doi trang thai theo cach nay." });
  }

  const scheduleRuleCheck = election.scheduleRuleCheck;
  return res.json({
    message: "Cap nhat trang thai thanh cong.",
    data: { election: election.election },
    ...(scheduleRuleCheck ? { scheduleRuleCheck } : {})
  });
});

router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
    });
    if (!election) return "NOT_FOUND" as const;
    if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) return "LOCKED" as const;
    await tx.election.delete({ where: { id: electionId } });
    return "DELETED" as const;
  });
  if (result === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
  if (result === "LOCKED") return res.status(409).json({
    message: "Khong the xoa cuoc bau cu da mo/dong hoac da phat sinh luot bo phieu. Hay giu lai de bao toan lich su."
  });
  return res.json({ message: "Da xoa cuoc bau cu." });
});

router.post("/:id/candidates", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const schema = z.object({
    candidateCode: z.string().trim().min(1).max(30),
    fullName: z.string().trim().min(2),
    manifesto: z.string().trim().max(2000).optional()
  });
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Thong tin ung vien khong hop le." });
  }

  const candidate = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
    });
    if (!election) return { error: "NOT_FOUND" as const };
    if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) {
      return { error: "LOCKED" as const };
    }
    const duplicate = await tx.candidate.findFirst({
      where: { electionId, candidateCode: { equals: parsed.data.candidateCode, mode: "insensitive" } },
      select: { id: true }
    });
    if (duplicate) return { error: "DUPLICATE_CODE" as const };
    const created = await tx.candidate.create({ data: { electionId, ...parsed.data } });
    return { candidate: created };
  });
  if ("error" in candidate) {
    if (candidate.error === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
    if (candidate.error === "DUPLICATE_CODE") return res.status(409).json({ message: "Ma ung vien da duoc su dung trong cuoc bau cu nay." });
    return res.status(409).json({ message: "Khong the them ung vien khi cuoc bau cu da mo/dong hoac da phat sinh luot bo phieu." });
  }

  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  res.status(201).json({ message: "Them ung vien thanh cong.", data: candidate, ...(scheduleRuleCheck ? { scheduleRuleCheck } : {}) });
});

router.patch("/:id/candidates/:candidateId", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  const candidateId = req.params.candidateId;

  if (!electionId || typeof candidateId !== "string" || !z.string().uuid().safeParse(candidateId).success) {
    return res.status(400).json({ message: "ID cuoc bau cu hoac ung vien khong hop le." });
  }

  const schema = z.object({
    candidateCode: z.string().trim().min(1).max(30).optional(),
    fullName: z.string().trim().min(2).optional(),
    manifesto: z.string().trim().max(2000).nullable().optional()
  }).refine(data => Object.keys(data).length > 0, {
    message: "Can cung cap it nhat mot thong tin de cap nhat."
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      message: "Thong tin cap nhat ung vien khong hop le.",
      errors: parsed.error.flatten()
    });
  }

  const candidate = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
    });
    if (!election) return { error: "NOT_FOUND" as const };
    const existing = await tx.candidate.findFirst({ where: { id: candidateId, electionId }, select: { id: true } });
    if (!existing) return { error: "CANDIDATE_NOT_FOUND" as const };
    if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) {
      return { error: "LOCKED" as const };
    }
    if (parsed.data.candidateCode) {
      const duplicate = await tx.candidate.findFirst({
        where: { electionId, id: { not: candidateId }, candidateCode: { equals: parsed.data.candidateCode, mode: "insensitive" } },
        select: { id: true }
      });
      if (duplicate) return { error: "DUPLICATE_CODE" as const };
    }
    return { candidate: await tx.candidate.update({ where: { id: candidateId }, data: parsed.data }) };
  });
  if ("error" in candidate) {
    if (candidate.error === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
    if (candidate.error === "CANDIDATE_NOT_FOUND") return res.status(404).json({ message: "Khong tim thay ung vien trong cuoc bau cu nay." });
    if (candidate.error === "DUPLICATE_CODE") return res.status(409).json({ message: "Ma ung vien da duoc su dung trong cuoc bau cu nay." });
    return res.status(409).json({ message: "Khong the sua ung vien khi cuoc bau cu da mo/dong hoac da phat sinh luot bo phieu." });
  }
  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  return res.json({ message: "Cap nhat ung vien thanh cong.", data: candidate.candidate, ...(scheduleRuleCheck ? { scheduleRuleCheck } : {}) });
});

router.delete("/:id/candidates/:candidateId", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  const candidateId = req.params.candidateId;

  if (!electionId || typeof candidateId !== "string" || !z.string().uuid().safeParse(candidateId).success) {
    return res.status(400).json({ message: "ID cuoc bau cu hoac ung vien khong hop le." });
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
    });
    if (!election) return "NOT_FOUND" as const;
    const existing = await tx.candidate.findFirst({ where: { id: candidateId, electionId }, select: { id: true } });
    if (!existing) return "CANDIDATE_NOT_FOUND" as const;
    if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) return "LOCKED" as const;
    await tx.candidate.delete({ where: { id: candidateId } });
    return "DELETED" as const;
  });
  if (result === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
  if (result === "CANDIDATE_NOT_FOUND") return res.status(404).json({ message: "Khong tim thay ung vien trong cuoc bau cu nay." });
  if (result === "LOCKED") return res.status(409).json({ message: "Khong the xoa ung vien khi cuoc bau cu da mo/dong hoac da phat sinh luot bo phieu." });
  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  return res.json({ message: "Da xoa ung vien.", ...(scheduleRuleCheck ? { scheduleRuleCheck } : {}) });
});

router.get("/my/participations", authenticate, async (req, res) => {
  if (req.user!.role !== "STUDENT") {
    return res.status(403).json({ message: "Chi sinh vien moi duoc xem lich su tham gia cua minh." });
  }

  const participations = await prisma.voteParticipation.findMany({
    where: { studentId: req.user!.id },
    select: {
      id: true,
      createdAt: true,
      election: {
        select: {
          id: true,
          title: true,
          startAt: true,
          endAt: true,
          status: true
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  // Chi tra thong tin xac nhan tham gia; khong truy van hoac tiet lo Ballot/Candidate.
  return res.json({
    data: participations.map(({ id, createdAt, election }) => ({
      receiptId: id,
      createdAt,
      election
    }))
  });
});

router.get("/:id/eligibility/me", authenticate, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const eligibility = await prisma.eligibility.findUnique({
    where: {
      electionId_studentId: {
        electionId: electionId,
        studentId: req.user!.id
      }
    },
    select: { id: true }
  });

  const participation = await prisma.voteParticipation.findUnique({
    where: {
      electionId_studentId: {
        electionId,
        studentId: req.user!.id
      }
    },
    select: { id: true }
  });

  res.json({
    eligible: Boolean(eligibility),
    hasVoted: Boolean(participation)
  });
});

// Mo phong chi duoc phep tren mot cuoc bau cu duoc chi dinh trong moi truong local/test.
router.get("/:id/simulation-preview", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });
  if (env.NODE_ENV === "production" || !env.VOTE_SIMULATION_ENABLED) {
    return res.status(403).json({ message: "Mo phong bo phieu chua duoc bat cho cuoc bau cu nay." });
  }

  const election = await prisma.election.findUnique({
    where: { id: electionId },
    select: {
      id: true, title: true, status: true, startAt: true, endAt: true,
      candidates: { select: { id: true, fullName: true } },
      _count: { select: { eligibilities: true, participations: true, ballots: true } }
    }
  });
  if (!election) return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
  if (election.status !== "OPEN") return res.status(409).json({ message: "Chi co the mo phong khi cuoc bau cu dang dien ra." });
  const votedStudentIds = (await prisma.voteParticipation.findMany({
    where: { electionId, studentId: { not: null } },
    select: { studentId: true }
  })).map(item => item.studentId!).filter(Boolean);
  const eligibleStudents = await prisma.eligibility.findMany({
    where: {
      electionId,
      student: { role: "STUDENT" },
      studentId: { notIn: votedStudentIds }
    },
    select: {
      student: { select: { id: true, studentCode: true, fullName: true } }
    }
  });
  const availableStudents = eligibleStudents.map(item => item.student);
  return res.json({
    data: {
      id: election.id, title: election.title, status: election.status,
      startAt: election.startAt, endAt: election.endAt,
      candidates: election.candidates,
      eligibleUnvotedCount: availableStudents.length,
      eligibleStudents: availableStudents,
      participationCount: election._count.participations,
      ballotCount: election._count.ballots
    }
  });
});

// Chay mo phong co chu y: endpoint tao VoteParticipation va Ballot that trong CSDL.
router.post("/:id/simulation-run", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  if (env.NODE_ENV === "production" || !env.VOTE_SIMULATION_ENABLED) {
    return res.status(403).json({ message: "Mô phỏng bỏ phiếu chưa được bật trong môi trường này." });
  }
  const confirmation = z.object({ confirmation: z.literal("TAO_PHIEU_KIEM_THU") }).safeParse(req.body);
  if (!confirmation.success) {
    return res.status(400).json({ message: "Thiếu xác nhận tạo phiếu kiểm thử." });
  }
  try {
    const result = await runVoteSimulation(electionId);
    return res.json({
      message: "Đã hoàn tất mô phỏng bỏ phiếu. Các lượt thành công đã được ghi vào dữ liệu bầu cử.",
      data: result
    });
  } catch (error) {
    return res.status(409).json({
      message: error instanceof Error ? error.message : "Không thể chạy mô phỏng bỏ phiếu."
    });
  }
});

// Sinh vien bo phieu. Danh tinh chi duoc ghi trong VoteParticipation,
// con Ballot khong chua studentId.
router.post("/:id/vote", authenticate, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) {
    return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });
  }

  if (req.user!.role !== "STUDENT") {
    return res.status(403).json({ message: "Chi sinh vien moi duoc bo phieu." });
  }

  const schema = z.object({
    candidateId: z.string().uuid()
  });
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Vui long chon ung vien hop le." });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
      const election = await tx.election.findUnique({
        where: { id: electionId },
        select: { id: true, status: true, startAt: true, endAt: true }
      });

      if (!election) {
        return { error: "NOT_FOUND" as const };
      }

      const now = new Date();
      if (
        election.status !== "OPEN" ||
        now < election.startAt ||
        now >= election.endAt
      ) {
        return { error: "ELECTION_CLOSED" as const };
      }

      const eligibility = await tx.eligibility.findUnique({
        where: {
          electionId_studentId: {
            electionId,
            studentId: req.user!.id
          }
        },
        select: { id: true }
      });

      if (!eligibility) {
        return { error: "NOT_ELIGIBLE" as const };
      }

      const candidate = await tx.candidate.findFirst({
        where: {
          id: parsed.data.candidateId,
          electionId
        },
        select: { id: true }
      });

      if (!candidate) {
        return { error: "INVALID_CANDIDATE" as const };
      }

      // Unique(electionId, studentId) ngan bo phieu hai lan,
      // ke ca khi hai request den gan nhu dong thoi.
      const participation = await tx.voteParticipation.create({
        data: {
          electionId,
          studentId: req.user!.id
        },
        select: { id: true, createdAt: true }
      });

      await tx.ballot.create({
        data: {
          electionId,
          candidateId: candidate.id
        },
        select: { id: true }
      });

      // Chi tra ma luot tham gia; khong tra ID cua ban ghi la phieu.
      return { participation };
    });

    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
      }
      if (result.error === "ELECTION_CLOSED") {
        return res.status(409).json({ message: "Cuoc bau cu chua mo hoac da ket thuc." });
      }
      if (result.error === "NOT_ELIGIBLE") {
        return res.status(403).json({ message: "Ban khong co trong danh sach du dieu kien bo phieu." });
      }
      return res.status(400).json({ message: "Ung vien khong thuoc cuoc bau cu nay." });
    }

    return res.status(201).json({
      message: "Bo phieu thanh cong.",
      data: { receiptId: result.participation.id, createdAt: result.participation.createdAt }
    });
  } catch (error) {
    // Loi unique constraint cho biet sinh vien da co ban ghi tham gia.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return res.status(409).json({ message: "Ban da bo phieu trong cuoc bau cu nay." });
    }
    throw error;
  }
});


/**
 * Ket qua chi duoc tra ve cho quan tri vien va khi cuoc bau cu da CLOSED.
 * Chi tra so lieu tong hop, khong tiet lo danh tinh nguoi bo phieu.
 */

router.post("/:id/audit-anchor", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  if (!isAuditPublisherConfigured()) {
    return res.status(503).json({ message: "Chưa cấu hình đầy đủ bộ ký và kết nối Blockchain kiểm toán. Chưa tạo giao dịch." });
  }

  const existing = await prisma.electionAuditAnchor.findFirst({ where: { electionId, chainId: BigInt(env.AUDIT_CHAIN_ID!), contractAddress: { equals: env.AUDIT_CONTRACT_ADDRESS!, mode: "insensitive" }, contractCodeHash: { equals: env.AUDIT_CONTRACT_CODE_HASH!, mode: "insensitive" } }, orderBy: { createdAt: "desc" } });
  if (existing?.status === "CONFIRMED") {
    return res.json({
      message: "Commitment của cuộc bầu cử đã được ghi nhận trên Blockchain.",
      data: {
        status: existing.status,
        electionRef: existing.electionRef,
        commitment: existing.commitment,
        chainId: existing.chainId.toString(),
        contractAddress: existing.contractAddress,
        contractCodeHash: existing.contractCodeHash,
        transactionHash: existing.transactionHash,
        blockNumber: existing.blockNumber?.toString() ?? null,
        blockHash: existing.blockHash,
        confirmedAt: existing.confirmedAt
      }
    });
  }
  if (existing?.status === "PENDING" && existing.transactionHash) {
    return res.status(202).json({
      message: "Giao dịch đã được gửi và đang chờ xác nhận. Không gửi giao dịch trùng.",
      data: { status: existing.status, transactionHash: existing.transactionHash, electionRef: existing.electionRef }
    });
  }

  const electionRef = existing?.electionRef ?? createElectionReference();
  const resultData = await prisma.$transaction(async tx => {
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: {
        id: true,
        status: true,
        eligibleVoterCountSnapshot: true
      }
    });
    if (!election) return { error: "NOT_FOUND" as const };
    if (election.status !== "CLOSED") return { error: "NOT_CLOSED" as const };

    const [eligibleCount, participationCount, ballotCount, groupedBallots] = await Promise.all([
      election.eligibleVoterCountSnapshot === null
        ? tx.eligibility.count({ where: { electionId } })
        : Promise.resolve(election.eligibleVoterCountSnapshot),
      tx.voteParticipation.count({ where: { electionId } }),
      tx.ballot.count({ where: { electionId } }),
      tx.ballot.groupBy({ by: ["candidateId"], where: { electionId }, _count: { _all: true } })
    ]);
    if (participationCount !== ballotCount) return { error: "COUNT_MISMATCH" as const };
    const aggregatedVoteCount = groupedBallots.reduce((sum, item) => sum + item._count._all, 0);
    if (aggregatedVoteCount !== ballotCount) return { error: "AGGREGATE_MISMATCH" as const };

    const candidateVotes = new Map(groupedBallots.map(item => [item.candidateId, item._count._all]));
    const candidates = await tx.candidate.findMany({
      where: { electionId },
      select: { id: true, candidateCode: true },
      orderBy: { candidateCode: "asc" }
    });
    const snapshot = {
      schema: "e-voting-result-snapshot",
      version: 1,
      electionRef,
      summary: {
        eligibleCount,
        participationCount,
        totalVotes: ballotCount,
        turnoutPercentage: eligibleCount > 0 ? Number(((participationCount / eligibleCount) * 100).toFixed(2)) : 0
      },
      candidates: candidates.map(candidate => ({
        candidateRef: createHash("sha256").update(candidate.candidateCode, "utf8").digest("hex"),
        votes: candidateVotes.get(candidate.id) ?? 0
      }))
    };
    return { snapshot };
  }, { isolationLevel: "Serializable" });

  if ("error" in resultData) {
    if (resultData.error === "NOT_FOUND") return res.status(404).json({ message: "Không tìm thấy cuộc bầu cử." });
    if (resultData.error === "NOT_CLOSED") return res.status(403).json({ message: "Chỉ được neo kết quả sau khi cuộc bầu cử đã đóng." });
    if (resultData.error === "COUNT_MISMATCH") return res.status(409).json({ message: "Số lượt tham gia và số lá phiếu không khớp. Đã khóa thao tác neo kết quả." });
    if (resultData.error === "AGGREGATE_MISMATCH") return res.status(409).json({ message: "Tổng phiếu theo ứng viên không khớp tổng số lá phiếu. Đã khóa thao tác neo kết quả." });
  }

  let anchor = existing;
  if (!anchor) {
    const salt = createAuditSalt();
    const commitment = createAuditCommitment(resultData.snapshot, salt);
    const encryptedVerificationData = encryptVerificationPayload({ snapshot: resultData.snapshot, salt }, env.AUDIT_ENCRYPTION_KEY!);
    try {
      anchor = await prisma.electionAuditAnchor.create({
        data: {
          electionId,
          electionRef,
          commitment,
          snapshotVersion: 1,
          chainId: BigInt(env.AUDIT_CHAIN_ID!),
          contractAddress: env.AUDIT_CONTRACT_ADDRESS!,
          contractCodeHash: env.AUDIT_CONTRACT_CODE_HASH!,
          encryptedVerificationData,
          status: "PENDING"
        }
      });
    } catch (error) {
      if (!(typeof error === "object" && error !== null && "code" in error && error.code === "P2002")) throw error;
      anchor = await prisma.electionAuditAnchor.findFirst({ where: { electionId, chainId: BigInt(env.AUDIT_CHAIN_ID!), contractAddress: { equals: env.AUDIT_CONTRACT_ADDRESS!, mode: "insensitive" }, contractCodeHash: { equals: env.AUDIT_CONTRACT_CODE_HASH!, mode: "insensitive" } }, orderBy: { createdAt: "desc" } });
      if (!anchor) throw error;
    }
  }

  if (!anchor) return res.status(500).json({ message: "Không thể khởi tạo bản ghi kiểm toán." });
  if (anchor.status !== "CONFIRMED") {
    if (
      anchor.snapshotVersion !== 1 ||
      anchor.chainId !== BigInt(env.AUDIT_CHAIN_ID!) ||
      anchor.contractAddress.toLowerCase() !== env.AUDIT_CONTRACT_ADDRESS!.toLowerCase() ||
      anchor.contractCodeHash.toLowerCase() !== env.AUDIT_CONTRACT_CODE_HASH!.toLowerCase()
    ) {
      return res.status(409).json({ message: "Cấu hình chain hoặc Smart Contract khác với bản ghi kiểm toán đã tạo. Không tự động chuyển bản ghi sang contract khác." });
    }
    const previousPayload = decryptVerificationPayload(anchor.encryptedVerificationData, env.AUDIT_ENCRYPTION_KEY!);
    if (canonicalJson(previousPayload.snapshot) !== canonicalJson(resultData.snapshot)) {
      return res.status(409).json({ message: "Kết quả hiện tại khác snapshot đã được tạo commitment trước đó. Không tự động tái sử dụng commitment cũ." });
    }
  }
  if (anchor.status === "PENDING" && anchor.transactionHash) {
    return res.status(202).json({ message: "Giao dịch đã được gửi và đang chờ xác nhận.", data: { status: anchor.status, transactionHash: anchor.transactionHash } });
  }

  try {
    const published = await publishElectionCommitment({
      rpcUrl: env.AUDIT_RPC_URL!,
      chainId: env.AUDIT_CHAIN_ID!,
      contractAddress: env.AUDIT_CONTRACT_ADDRESS!,
      contractCodeHash: env.AUDIT_CONTRACT_CODE_HASH!,
      privateKey: env.AUDIT_PUBLISHER_PRIVATE_KEY!,
      confirmations: env.AUDIT_CONFIRMATIONS
    }, anchor.electionRef, anchor.commitment, async transactionHash => {
      await prisma.electionAuditAnchor.update({
        where: { id: anchor!.id },
        data: { status: "PENDING", transactionHash, errorMessage: null }
      });
    });

    const confirmed = await prisma.electionAuditAnchor.update({
      where: { id: anchor.id },
      data: {
        status: published.confirmed ? "CONFIRMED" : "PENDING",
        transactionHash: published.transactionHash ?? anchor.transactionHash,
        blockNumber: published.blockNumber === null ? anchor.blockNumber : BigInt(published.blockNumber),
        blockHash: published.blockHash ?? anchor.blockHash,
        errorMessage: null,
        confirmedAt: published.confirmed ? new Date() : null
      }
    });
    const responseData = {
      status: confirmed.status,
      electionRef: confirmed.electionRef,
      commitment: confirmed.commitment,
      chainId: confirmed.chainId.toString(),
      contractAddress: confirmed.contractAddress,
      contractCodeHash: confirmed.contractCodeHash,
      transactionHash: confirmed.transactionHash,
      blockNumber: confirmed.blockNumber?.toString() ?? null,
      blockHash: confirmed.blockHash,
      confirmedAt: confirmed.confirmedAt
    };
    if (!published.confirmed) {
      return res.status(202).json({
        message: "Đã tìm thấy giao dịch neo commitment nhưng chưa đủ số xác nhận. Bản ghi tiếp tục ở trạng thái PENDING.",
        data: responseData
      });
    }
    return res.json({
      message: published.alreadyAnchored
        ? "Đã khôi phục thông tin giao dịch neo commitment từ sự kiện Blockchain và xác nhận thành công."
        : "Đã neo commitment kết quả lên Blockchain và nhận đủ xác nhận.",
      data: responseData
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể gửi giao dịch kiểm toán.";
    const hasSubmittedTransaction = Boolean(anchor.transactionHash);
    const terminalFailure = [
      "AUDIT_TRANSACTION_FAILED",
      "AUDIT_COMMITMENT_CONFLICT",
      "AUDIT_CHAIN_MISMATCH",
      "AUDIT_CONTRACT_NOT_DEPLOYED",
      "AUDIT_PUBLISHER_NOT_OWNER"
    ].some(code => message.includes(code));
    const keepPending = (hasSubmittedTransaction || message.includes("AUDIT_ANCHOR_EVENT_NOT_FOUND")) && !terminalFailure;
    const updated = await prisma.electionAuditAnchor.update({
      where: { id: anchor.id },
      data: {
        status: keepPending ? "PENDING" : "FAILED",
        errorMessage: message.slice(0, 1000)
      }
    });
    return res.status(keepPending ? 202 : 502).json({
      message: keepPending
        ? "Giao dịch đã được gửi nhưng chưa xác nhận được. Bản ghi giữ trạng thái PENDING để đối soát; không gửi giao dịch trùng."
        : "Không thể neo commitment lên Blockchain.",
      data: { status: updated.status, transactionHash: updated.transactionHash, electionRef: updated.electionRef }
    });
  }
});

router.get("/:id/audit-anchors", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const anchors = await prisma.electionAuditAnchor.findMany({
    where: { electionId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true, status: true, electionRef: true, commitment: true,
      chainId: true, contractAddress: true, contractCodeHash: true,
      transactionHash: true, blockNumber: true, blockHash: true,
      confirmedAt: true, createdAt: true, errorMessage: true
    }
  });
  return res.json({
    data: anchors.map(anchor => ({
      ...anchor,
      chainId: anchor.chainId.toString(),
      blockNumber: anchor.blockNumber?.toString() ?? null,
      lastAttemptFailed: anchor.status === "FAILED"
    })),
    activeConfiguration: {
      chainId: env.AUDIT_CHAIN_ID?.toString() ?? null,
      contractAddress: env.AUDIT_CONTRACT_ADDRESS ?? null,
      contractCodeHash: env.AUDIT_CONTRACT_CODE_HASH ?? null
    }
  });
});

router.get("/:id/audit-anchor", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const anchor = await prisma.electionAuditAnchor.findFirst({ where: { electionId, chainId: BigInt(env.AUDIT_CHAIN_ID!), contractAddress: { equals: env.AUDIT_CONTRACT_ADDRESS!, mode: "insensitive" }, contractCodeHash: { equals: env.AUDIT_CONTRACT_CODE_HASH!, mode: "insensitive" } }, orderBy: { createdAt: "desc" } });
  if (!anchor) return res.status(404).json({ message: "Cuộc bầu cử chưa có bản ghi kiểm toán Blockchain." });
  return res.json({
    data: {
      status: anchor.status,
      electionRef: anchor.electionRef,
      commitment: anchor.commitment,
      chainId: anchor.chainId.toString(),
      contractAddress: anchor.contractAddress,
      contractCodeHash: anchor.contractCodeHash,
      transactionHash: anchor.transactionHash,
      blockNumber: anchor.blockNumber?.toString() ?? null,
      blockHash: anchor.blockHash,
      lastAttemptFailed: anchor.status === "FAILED",
      confirmedAt: anchor.confirmedAt
    }
  });
});


router.get("/:id/audit-anchor/verify", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  if (!isAuditVerificationConfigured()) {
    return res.status(503).json({ message: "Chưa cấu hình đầy đủ quyền đọc Blockchain và khóa giải mã dữ liệu kiểm toán." });
  }

  const anchor = await prisma.electionAuditAnchor.findFirst({ where: { electionId, chainId: BigInt(env.AUDIT_CHAIN_ID!), contractAddress: { equals: env.AUDIT_CONTRACT_ADDRESS!, mode: "insensitive" }, contractCodeHash: { equals: env.AUDIT_CONTRACT_CODE_HASH!, mode: "insensitive" } }, orderBy: { createdAt: "desc" } });
  if (!anchor) return res.status(404).json({ message: "Cuộc bầu cử chưa có bản ghi kiểm toán Blockchain." });
  if (
    anchor.chainId !== BigInt(env.AUDIT_CHAIN_ID!) ||
    anchor.contractAddress.toLowerCase() !== env.AUDIT_CONTRACT_ADDRESS!.toLowerCase() ||
    anchor.contractCodeHash.toLowerCase() !== env.AUDIT_CONTRACT_CODE_HASH!.toLowerCase()
  ) {
    return res.status(409).json({ message: "Cấu hình chain hoặc Smart Contract khác với bản ghi kiểm toán; từ chối xác minh trên mạng khác." });
  }

  let payload: ReturnType<typeof decryptVerificationPayload>;
  try {
    payload = decryptVerificationPayload(anchor.encryptedVerificationData, env.AUDIT_ENCRYPTION_KEY!);
  } catch {
    return res.status(409).json({
      data: { offChainValid: false, onChainMatches: false, verified: false, status: anchor.status },
      message: "Không thể giải mã payload kiểm toán hoặc dữ liệu xác minh đã bị thay đổi."
    });
  }
  const snapshotReferenceMatches = payload.snapshot.electionRef === anchor.electionRef;
  const snapshotVersionMatches = payload.snapshot.version === anchor.snapshotVersion;
  const offChainValid = snapshotReferenceMatches && snapshotVersionMatches && verifyAuditCommitment(payload, anchor.commitment);

  // Rebuild the snapshot from current PostgreSQL records; do not trust the stored snapshot
  // for this check. The original salt is used only to validate the historical commitment.
  const currentElection = await prisma.election.findUnique({
    where: { id: electionId },
    select: { id: true, eligibleVoterCountSnapshot: true }
  });
  if (!currentElection) return res.status(404).json({ message: "Không tìm thấy cuộc bầu cử." });

  const [eligibleCount, participationCount, ballotCount, groupedBallots, candidates] = await Promise.all([
    currentElection.eligibleVoterCountSnapshot === null
      ? prisma.eligibility.count({ where: { electionId } })
      : Promise.resolve(currentElection.eligibleVoterCountSnapshot),
    prisma.voteParticipation.count({ where: { electionId } }),
    prisma.ballot.count({ where: { electionId } }),
    prisma.ballot.groupBy({ by: ["candidateId"], where: { electionId }, _count: { _all: true } }),
    prisma.candidate.findMany({
      where: { electionId },
      select: { id: true, candidateCode: true },
      orderBy: { candidateCode: "asc" }
    })
  ]);
  const aggregatedVoteCount = groupedBallots.reduce((sum, item) => sum + item._count._all, 0);
  const candidateVotes = new Map(groupedBallots.map(item => [item.candidateId, item._count._all]));
  const currentSnapshot = {
    schema: "e-voting-result-snapshot",
    version: anchor.snapshotVersion,
    electionRef: anchor.electionRef,
    summary: {
      eligibleCount,
      participationCount,
      totalVotes: ballotCount,
      turnoutPercentage: eligibleCount > 0 ? Number(((participationCount / eligibleCount) * 100).toFixed(2)) : 0
    },
    candidates: candidates.map(candidate => ({
      candidateRef: createHash("sha256").update(candidate.candidateCode, "utf8").digest("hex"),
      votes: candidateVotes.get(candidate.id) ?? 0
    }))
  };
  const currentCommitment = createAuditCommitment(currentSnapshot, payload.salt);
  const currentDataMatches = participationCount === ballotCount &&
    aggregatedVoteCount === ballotCount &&
    canonicalJson(currentSnapshot) === canonicalJson(payload.snapshot) &&
    currentCommitment.toLowerCase() === anchor.commitment.toLowerCase();

  const onChain = await readOnChainElectionCommitment({
    rpcUrl: env.AUDIT_RPC_URL!,
    chainId: env.AUDIT_CHAIN_ID!,
    contractAddress: anchor.contractAddress,
    contractCodeHash: anchor.contractCodeHash,
    confirmations: env.AUDIT_CONFIRMATIONS
  }, anchor.electionRef);
  const onChainMatches = onChain.exists && onChain.onChainCommitment.toLowerCase() === anchor.commitment.toLowerCase();

  return res.json({
    data: {
      offChainValid,
      currentDataMatches,
      onChainMatches,
      verified: anchor.status === "CONFIRMED" && offChainValid && currentDataMatches && onChainMatches,
      status: anchor.status,
      electionRef: anchor.electionRef,
      commitment: anchor.commitment,
      onChainCommitment: onChain.onChainCommitment,
      transactionHash: anchor.transactionHash,
      blockNumber: anchor.blockNumber?.toString() ?? null,
      blockHash: anchor.blockHash
    }
  });
});

router.post("/:id/audit-anchor/reconcile", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  if (!isAuditVerificationConfigured()) {
    return res.status(503).json({ message: "Chưa cấu hình đầy đủ quyền đọc Blockchain để đối soát giao dịch." });
  }

  const anchor = await prisma.electionAuditAnchor.findFirst({ where: { electionId, chainId: BigInt(env.AUDIT_CHAIN_ID!), contractAddress: { equals: env.AUDIT_CONTRACT_ADDRESS!, mode: "insensitive" }, contractCodeHash: { equals: env.AUDIT_CONTRACT_CODE_HASH!, mode: "insensitive" } }, orderBy: { createdAt: "desc" } });
  if (!anchor) return res.status(404).json({ message: "Không tìm thấy bản ghi kiểm toán." });
  if (!anchor.transactionHash) {
    return res.status(409).json({ message: "Bản ghi chưa có transaction hash để đối soát. Hãy xử lý lần gửi trước trước khi thử lại." });
  }
  if (
    anchor.chainId !== BigInt(env.AUDIT_CHAIN_ID!) ||
    anchor.contractAddress.toLowerCase() !== env.AUDIT_CONTRACT_ADDRESS!.toLowerCase() ||
    anchor.contractCodeHash.toLowerCase() !== env.AUDIT_CONTRACT_CODE_HASH!.toLowerCase()
  ) {
    return res.status(409).json({ message: "Cấu hình chain hoặc Smart Contract khác với bản ghi đã tạo; từ chối đối soát trên mạng khác." });
  }

  const result = await reconcileElectionAuditTransaction({
    rpcUrl: env.AUDIT_RPC_URL!,
    chainId: env.AUDIT_CHAIN_ID!,
    contractAddress: anchor.contractAddress,
    contractCodeHash: anchor.contractCodeHash,
    confirmations: env.AUDIT_CONFIRMATIONS
  }, anchor.electionRef, anchor.commitment, anchor.transactionHash);

  const updated = await prisma.electionAuditAnchor.update({
    where: { id: anchor.id },
    data: {
      status: result.status,
      blockNumber: result.blockNumber === null ? null : BigInt(result.blockNumber),
      blockHash: result.blockHash,
      errorMessage: result.reason ?? null,
      confirmedAt: result.status === "CONFIRMED" ? (anchor.confirmedAt ?? new Date()) : null
    }
  });
  return res.status(result.status === "PENDING" ? 202 : result.status === "FAILED" ? 409 : 200).json({
    message: result.status === "CONFIRMED"
      ? "Giao dịch đã đủ số confirmation và commitment khớp Blockchain."
      : result.status === "PENDING"
        ? "Giao dịch vẫn đang chờ được ghi nhận hoặc đủ số confirmation."
        : "Đối soát phát hiện giao dịch thất bại hoặc commitment không khớp.",
    data: {
      status: updated.status,
      transactionHash: updated.transactionHash,
      blockNumber: updated.blockNumber?.toString() ?? null,
      blockHash: updated.blockHash,
      confirmations: result.confirmations,
      onChainCommitment: result.onChainCommitment
    }
  });
});

router.get("/:id/live-results", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  // Doc toan bo thong ke trong cung mot snapshot de tranh ghep so lieu
  // truoc va sau mot giao dich bo phieu dang dien ra.
  const result = await prisma.$transaction(async tx => {
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: {
        id: true, title: true, status: true, startAt: true, eligibleVoterCountSnapshot: true,
        candidates: { select: { id: true, candidateCode: true, fullName: true }, orderBy: { candidateCode: "asc" } }
      }
    });
    if (!election) return { error: "NOT_FOUND" as const };
    if (election.status !== "OPEN") return { error: "NOT_OPEN" as const };

    const [eligibleCount, participationCount, ballotCount, groupedBallots, ballotTimelineRows] = await Promise.all([
      election.eligibleVoterCountSnapshot === null
        ? tx.eligibility.count({ where: { electionId } })
        : Promise.resolve(election.eligibleVoterCountSnapshot),
      tx.voteParticipation.count({ where: { electionId } }),
      tx.ballot.count({ where: { electionId } }),
      tx.ballot.groupBy({ by: ["candidateId"], where: { electionId }, _count: { _all: true } }),
      tx.ballot.findMany({ where: { electionId }, select: { candidateId: true, createdAt: true }, orderBy: { createdAt: "asc" } })
    ]);

    const groupedVoteCount = groupedBallots.reduce((sum, item) => sum + item._count._all, 0);
    if (participationCount !== ballotCount || groupedVoteCount !== ballotCount) {
      return { error: "INTEGRITY_MISMATCH" as const };
    }

    const counts = new Map(groupedBallots.map(item => [item.candidateId, item._count._all]));
    const candidates = election.candidates.map(candidate => {
      const votes = counts.get(candidate.id) ?? 0;
      return {
        id: candidate.id, candidateCode: candidate.candidateCode, fullName: candidate.fullName,
        votes, percentage: ballotCount > 0 ? Number(((votes / ballotCount) * 100).toFixed(2)) : 0
      };
    });

    return {
      data: {
        election: { id: election.id, title: election.title, status: election.status },
        summary: {
          eligibleCount, participationCount, totalVotes: ballotCount,
          turnoutPercentage: eligibleCount > 0 ? Number(((participationCount / eligibleCount) * 100).toFixed(2)) : 0
        },
        candidates,
        timeline: buildVoteTimeline(ballotTimelineRows, election.candidates.map(candidate => candidate.id), election.startAt),
        updatedAt: new Date().toISOString()
      }
    };
  }, { isolationLevel: "RepeatableRead" });

  if ("error" in result) {
    if (result.error === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
    if (result.error === "NOT_OPEN") {
      return res.status(409).json({ message: "Thong ke truc tiep chi kha dung khi cuoc bau cu dang dien ra." });
    }
    return res.status(409).json({
      message: "Du lieu tham gia va so phieu bau khong khop. Thong ke tam thoi bi an de kiem tra tinh toan ven."
    });
  }

  return res.json({ data: result.data });
});

router.patch("/:id/result-decision", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const parsed = z.object({ decision: z.enum(["RECOGNIZED", "REJECTED"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Trạng thái công nhận kết quả không hợp lệ." });

  const updated = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({ where: { id: electionId }, select: { id: true, status: true } });
    if (!election) return { error: "NOT_FOUND" as const };
    if (election.status !== "CLOSED") return { error: "NOT_CLOSED" as const };

    const [participationCount, ballotCount] = await Promise.all([
      tx.voteParticipation.count({ where: { electionId } }),
      tx.ballot.count({ where: { electionId } })
    ]);
    if (participationCount !== ballotCount) return { error: "INTEGRITY_MISMATCH" as const };

    return tx.election.update({
      where: { id: electionId },
      data: { resultDecision: parsed.data.decision, resultDecisionAt: new Date(), resultDecidedById: req.user!.id },
      select: { id: true, resultDecision: true, resultDecisionAt: true, resultDecidedById: true }
    });
  }, { isolationLevel: "Serializable" });

  if ("error" in updated) {
    if (updated.error === "NOT_FOUND") return res.status(404).json({ message: "Không tìm thấy cuộc bầu cử." });
    if (updated.error === "INTEGRITY_MISMATCH") return res.status(409).json({ message: "Dữ liệu tham gia và số phiếu bầu không khớp. Hệ thống khóa quyết định công nhận để kiểm tra tính toàn vẹn." });
    return res.status(403).json({ message: "Chỉ được quyết định công nhận sau khi cuộc bầu cử đã kết thúc." });
  }
  return res.json({ message: updated.resultDecision === "RECOGNIZED" ? "Đã công nhận kết quả bầu cử." : "Đã ghi nhận quyết định không công nhận kết quả.", data: updated });
});

router.get("/:id/results", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) {
    return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });
  }

  const election = await prisma.election.findUnique({
    where: { id: electionId },
    select: {
      id: true,
      title: true,
      status: true,
      startAt: true,
      resultDecision: true,
      resultDecisionAt: true,
      resultDecidedById: true,
      eligibleVoterCountSnapshot: true,
      candidates: {
        select: { id: true, candidateCode: true, fullName: true },
        orderBy: { candidateCode: "asc" }
      }
    }
  });

  if (!election) {
    return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
  }

  if (election.status !== "CLOSED") {
    return res.status(403).json({
      message: "Ket qua chi duoc cong bo khi cuoc bau cu da ket thuc."
    });
  }

  const [eligibleCount, participationCount, ballotCount, groupedBallots, ballotTimelineRows] = await Promise.all([
    election.eligibleVoterCountSnapshot === null
      ? prisma.eligibility.count({ where: { electionId } })
      : Promise.resolve(election.eligibleVoterCountSnapshot),
    prisma.voteParticipation.count({ where: { electionId } }),
    prisma.ballot.count({ where: { electionId } }),
    prisma.ballot.groupBy({
      by: ["candidateId"],
      where: { electionId },
      _count: { _all: true }
    }),
    prisma.ballot.findMany({
      where: { electionId },
      select: { candidateId: true, createdAt: true },
      orderBy: { createdAt: "asc" }
    })
  ]);

  if (participationCount !== ballotCount) {
    return res.status(409).json({
      message: "Du lieu tham gia va so phieu bau khong khop. Ket qua tam thoi bi khoa de kiem tra tinh toan ven."
    });
  }

  // Luu lich su danh gia Rules nhung khong dung ket qua Rules de chan Admin xem ket qua da dong.
  await evaluateElectionRules(prisma, electionId, "BEFORE_RESULT_PUBLICATION", {
    election: {
      participationCount,
      eligibleVoterCount: eligibleCount,
      ballotCount,
      turnoutPercentage: eligibleCount > 0 ? (participationCount / eligibleCount) * 100 : 0
    }
  });

  const counts = new Map(groupedBallots.map(item => [item.candidateId, item._count._all]));
  const candidates = election.candidates.map(candidate => {
    const votes = counts.get(candidate.id) ?? 0;
    return {
      id: candidate.id,
      candidateCode: candidate.candidateCode,
      fullName: candidate.fullName,
      votes,
      percentage: ballotCount > 0 ? Number(((votes / ballotCount) * 100).toFixed(2)) : 0
    };
  });

  return res.json({
    data: {
      election: { id: election.id, title: election.title, status: election.status, resultDecision: election.resultDecision, resultDecisionAt: election.resultDecisionAt, resultDecidedById: election.resultDecidedById },
      summary: {
        eligibleCount,
        participationCount,
        totalVotes: ballotCount,
        turnoutPercentage: eligibleCount > 0
          ? Number(((participationCount / eligibleCount) * 100).toFixed(2))
          : 0
      },
      candidates,
      timeline: buildVoteTimeline(ballotTimelineRows, election.candidates.map(candidate => candidate.id), election.startAt)
    }
  });
});

router.get("/:id/eligibility", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId || !z.string().uuid().safeParse(electionId).success) {
    return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });
  }

  const election = await prisma.election.findUnique({ where: { id: electionId }, select: { id: true } });
  if (!election) return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });

  const eligibilities = await prisma.eligibility.findMany({
    where: { electionId },
    include: { student: { select: { id: true, studentCode: true, fullName: true, email: true } } },
    orderBy: { student: { studentCode: "asc" } }
  });
  return res.json({ data: eligibilities.map((item) => item.student) });
});

router.delete("/:id/eligibility/:studentId", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  const studentId = typeof req.params.studentId === "string" ? req.params.studentId : "";
  if (!electionId || !z.string().uuid().safeParse(studentId).success) {
    return res.status(400).json({ message: "ID cuoc bau cu hoac sinh vien khong hop le." });
  }

  const result = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
    });
    if (!election) return { error: "NOT_FOUND" as const };
    if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) {
      return { error: "LOCKED" as const };
    }
    const eligibility = await tx.eligibility.findUnique({
      where: { electionId_studentId: { electionId, studentId } }
    });
    if (!eligibility) return { error: "NOT_FOUND_ELIGIBILITY" as const };
    await tx.eligibility.delete({ where: { electionId_studentId: { electionId, studentId } } });
    return { success: true };
  });

  if ("error" in result) {
    if (result.error === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
    if (result.error === "NOT_FOUND_ELIGIBILITY") return res.status(404).json({ message: "Sinh vien khong nam trong danh sach du dieu kien cua cuoc bau cu." });
    return res.status(409).json({ message: "Khong the thay doi danh sach du dieu kien khi cuoc bau cu da mo/dong hoac da phat sinh luot bo phieu." });
  }
  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  return res.json({ message: "Da xoa sinh vien khoi danh sach du dieu kien cua cuoc bau cu.", ...(scheduleRuleCheck ? { scheduleRuleCheck } : {}) });
});

router.post("/:id/eligibility", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const schema = z.object({ studentCode: z.string().min(1) });
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Ma sinh vien khong hop le." });
  }

  const student = await prisma.student.findFirst({
    where: { studentCode: parsed.data.studentCode, role: "STUDENT" }
  });

  if (!student) return res.status(404).json({ message: "Khong tim thay sinh vien hop le." });

  const eligibility = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    const election = await tx.election.findUnique({
      where: { id: electionId },
      select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
    });
    if (!election) return { error: "NOT_FOUND" as const };
    if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) {
      return { error: "LOCKED" as const };
    }
    const saved = await tx.eligibility.upsert({
      where: { electionId_studentId: { electionId, studentId: student.id } },
      update: {},
      create: { electionId, studentId: student.id }
    });
    return { eligibility: saved };
  });
  if ("error" in eligibility) {
    if (eligibility.error === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
    return res.status(409).json({ message: "Khong the thay doi danh sach du dieu kien khi cuoc bau cu da mo/dong hoac da phat sinh luot bo phieu." });
  }

  const scheduleRuleCheck = await refreshScheduledElectionRules(electionId);
  res.status(201).json({
    message: "Da them sinh vien vao danh sach du dieu kien.",
    data: eligibility.eligibility,
    ...(scheduleRuleCheck ? { scheduleRuleCheck } : {})
  });
});

export default router;
