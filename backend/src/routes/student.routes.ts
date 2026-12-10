import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

const createStudentSchema = z.object({
  studentCode: z.string().trim().min(2),
  fullName: z.string().trim().min(2),
  email: z.string().trim().email().transform(value => value.toLowerCase()),
  password: z.string().min(8)
});

router.get("/", async (_req, res) => {
  const students = await prisma.student.findMany({
    select: {
      id: true,
      studentCode: true,
      fullName: true,
      email: true,
      role: true,
      createdAt: true,
      _count: { select: { participations: true } }
    },
    where: { role: "STUDENT" },
    orderBy: { createdAt: "desc" }
  });
  res.json({ data: students });
});

router.post("/", async (req, res) => {
  const parsed = createStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Du lieu sinh vien khong hop le.", errors: parsed.error.flatten() });
  }

  const { password, ...data } = parsed.data;
  const duplicate = await prisma.student.findFirst({
    where: {
      OR: [
        { studentCode: { equals: data.studentCode } },
        { email: { equals: data.email, mode: "insensitive" } }
      ]
    },
    select: { studentCode: true, email: true }
  });
  if (duplicate) {
    const conflicts = [];
    if (duplicate.studentCode === data.studentCode) conflicts.push("studentCode");
    if (duplicate.email.toLowerCase() === data.email.toLowerCase()) conflicts.push("email");
    return res.status(409).json({
      message: "Ma sinh vien hoac email da ton tai.",
      conflicts
    });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const student = await prisma.student.create({
      data: { ...data, passwordHash },
      select: {
        id: true,
        studentCode: true,
        fullName: true,
        email: true,
        role: true
      }
    });
    return res.status(201).json({ message: "Tao sinh vien thanh cong.", data: student });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return res.status(409).json({ message: "Ma sinh vien hoac email da ton tai." });
    }
    throw error;
  }
});

router.post("/bulk", async (req, res) => {
  const schema = z.object({
    students: z.array(createStudentSchema).min(1).max(500)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Danh sach sinh vien khong hop le.", errors: parsed.error.flatten() });

  const normalized = parsed.data.students.map((item) => ({
    studentCode: item.studentCode.trim(),
    fullName: item.fullName.trim().replace(/\s+/g, " "),
    email: item.email.trim().toLowerCase(),
    password: item.password
  }));
  const codes = normalized.map(x => x.studentCode);
  const emails = normalized.map(x => x.email);
  if (new Set(codes).size !== codes.length) return res.status(409).json({ message: "File co ma sinh vien bi trung." });
  if (new Set(emails).size !== emails.length) return res.status(409).json({ message: "File co email bi trung." });

  const existing = await prisma.student.findMany({
    where: {
      OR: [
        ...normalized.map(item => ({ studentCode: { equals: item.studentCode } })),
        ...emails.map(email => ({ email: { equals: email, mode: "insensitive" as const } }))
      ]
    },
    select: { studentCode: true, email: true }
  });
  if (existing.length) return res.status(409).json({
    message: "Co ma sinh vien hoac email da ton tai trong he thong.",
    conflicts: existing.map(x => ({ studentCode: x.studentCode, email: x.email }))
  });

  const records = await Promise.all(normalized.map(async ({ password, ...data }) => ({
    ...data,
    passwordHash: await bcrypt.hash(password, 12),
    role: "STUDENT" as const
  })));
  const created = await prisma.$transaction(async (tx) => {
    await tx.student.createMany({ data: records });
    return tx.student.findMany({
      where: { studentCode: { in: normalized.map(x => x.studentCode) } },
      select: { id: true, studentCode: true, fullName: true, email: true, role: true }
    });
  });
  return res.status(201).json({ message: `Da nhap ${created.length} sinh vien.`, data: created });
});

router.delete("/:id", async (req, res) => {
  if (!z.string().uuid().safeParse(req.params.id).success) {
    return res.status(400).json({ message: "ID sinh vien khong hop le." });
  }

  const result = await prisma.$transaction(async (tx) => {
    const student = await tx.student.findFirst({
      where: { id: req.params.id, role: "STUDENT" },
      select: {
        id: true,
        _count: { select: { participations: true } },
        eligibilities: { select: { electionId: true }, orderBy: { electionId: "asc" } }
      }
    });
    if (!student) return "NOT_FOUND" as const;

    // Serialize account deletion with voting and eligibility changes for every related election.
    for (const { electionId } of student.eligibilities) {
      await tx.$queryRaw`SELECT "id" FROM "Election" WHERE "id" = ${electionId}::uuid FOR UPDATE`;
    }

    // Recheck after acquiring election locks; a vote may have completed while locks were being acquired.
    const participationCount = await tx.voteParticipation.count({
      where: { studentId: student.id }
    });

    // SET NULL preserves anonymous participation history when the account is deleted.
    await tx.student.delete({ where: { id: student.id } });
    return { deleted: true, participationCount };
  });
  if (result === "NOT_FOUND") return res.status(404).json({ message: "Khong tim thay tai khoan sinh vien." });
  return res.json({
    message: result.participationCount > 0
      ? "Da xoa tai khoan. Lich su tham gia bau cu duoc giu lai duoi dang an danh."
      : "Da xoa tai khoan sinh vien.",
    participationCount: result.participationCount
  });
});

export default router;
