import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

function getElectionId(req: import("express").Request): string | null {
  const id = req.params.id;
  return typeof id === "string" ? id : null;
}

const electionSchema = z.object({
  title: z.string().min(3),
  description: z.string().optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime()
});

router.get("/", async (_req, res) => {
  const elections = await prisma.election.findMany({
    include: { candidates: true, _count: { select: { eligibilities: true } } },
    orderBy: { createdAt: "desc" }
  });
  res.json({ data: elections });
});

router.get("/:id", async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const election = await prisma.election.findUnique({
    where: { id: electionId },
    include: { candidates: true }
  });

  if (!election) return res.status(404).json({ message: "Khong tim thay cuoc bau cu." });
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

  const election = await prisma.election.create({
    data: {
      ...parsed.data,
      startAt,
      endAt,
      createdById: req.user!.id
    }
  });

  res.status(201).json({ message: "Tao cuoc bau cu thanh cong.", data: election });
});

router.patch("/:id/status", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const schema = z.object({
    status: z.enum(["DRAFT", "SCHEDULED", "OPEN", "CLOSED"])
  });
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Trang thai khong hop le." });
  }

  const election = await prisma.election.update({
    where: { id: electionId },
    data: { status: parsed.data.status }
  });

  res.json({ message: "Cap nhat trang thai thanh cong.", data: election });
});

router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  await prisma.election.delete({ where: { id: electionId } });
  res.json({ message: "Da xoa cuoc bau cu." });
});

router.post("/:id/candidates", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const schema = z.object({
    candidateCode: z.string().min(1),
    fullName: z.string().min(2),
    manifesto: z.string().optional()
  });
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Thong tin ung vien khong hop le." });
  }

  const candidate = await prisma.candidate.create({
    data: {
      electionId: electionId,
      ...parsed.data
    }
  });

  res.status(201).json({ message: "Them ung vien thanh cong.", data: candidate });
});

router.patch("/:id/candidates/:candidateId", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  const candidateId = req.params.candidateId;

  if (!electionId || typeof candidateId !== "string") {
    return res.status(400).json({ message: "ID cuoc bau cu hoac ung vien khong hop le." });
  }

  const schema = z.object({
    candidateCode: z.string().trim().min(1).optional(),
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

  const existing = await prisma.candidate.findFirst({
    where: { id: candidateId, electionId },
    select: { id: true }
  });

  if (!existing) {
    return res.status(404).json({ message: "Khong tim thay ung vien trong cuoc bau cu nay." });
  }

  const candidate = await prisma.candidate.update({
    where: { id: candidateId },
    data: parsed.data
  });

  return res.json({ message: "Cap nhat ung vien thanh cong.", data: candidate });
});

router.delete("/:id/candidates/:candidateId", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  const candidateId = req.params.candidateId;

  if (!electionId || typeof candidateId !== "string") {
    return res.status(400).json({ message: "ID cuoc bau cu hoac ung vien khong hop le." });
  }

  const existing = await prisma.candidate.findFirst({
    where: { id: candidateId, electionId },
    select: { id: true }
  });

  if (!existing) {
    return res.status(404).json({ message: "Khong tim thay ung vien trong cuoc bau cu nay." });
  }

  await prisma.candidate.delete({ where: { id: candidateId } });
  return res.json({ message: "Da xoa ung vien." });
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

  res.json({ eligible: Boolean(eligibility) });
});

router.post("/:id/eligibility", authenticate, requireAdmin, async (req, res) => {
  const electionId = getElectionId(req);
  if (!electionId) return res.status(400).json({ message: "ID cuoc bau cu khong hop le." });

  const schema = z.object({ studentCode: z.string().min(1) });
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: "Ma sinh vien khong hop le." });
  }

  const student = await prisma.student.findUnique({
    where: { studentCode: parsed.data.studentCode }
  });

  if (!student) return res.status(404).json({ message: "Khong tim thay sinh vien." });

  const eligibility = await prisma.eligibility.upsert({
    where: {
      electionId_studentId: {
        electionId: electionId,
        studentId: student.id
      }
    },
    update: {},
    create: {
      electionId: electionId,
      studentId: student.id
    }
  });

  res.status(201).json({
    message: "Da them sinh vien vao danh sach du dieu kien.",
    data: eligibility
  });
});

export default router;
