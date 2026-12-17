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
  email: z.string().trim().toLowerCase().email(),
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
      createdAt: true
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
  const passwordHash = await bcrypt.hash(password, 12);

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

  res.status(201).json({ message: "Tao sinh vien thanh cong.", data: student });
});

router.post("/bulk", async (req, res) => {
  const rows = z.array(z.unknown()).max(500).safeParse(req.body?.rows);
  if (!rows.success || rows.data.length === 0) return res.status(400).json({ message: "File CSV phai co tu 1 den 500 dong du lieu." });
  const errors: Array<{ row: number; message: string }> = [];
  const created: Array<{ studentCode: string; fullName: string }> = [];
  const seenCodes = new Set<string>();
  const seenEmails = new Set<string>();
  for (let index = 0; index < rows.data.length; index++) {
    const parsed = createStudentSchema.safeParse(rows.data[index]);
    if (!parsed.success) { errors.push({ row: index + 2, message: "Thieu hoac sai ma sinh vien, ho ten, email hoac mat khau (toi thieu 8 ky tu)." }); continue; }
    const item = { ...parsed.data, studentCode: parsed.data.studentCode.trim(), fullName: parsed.data.fullName.trim(), email: parsed.data.email.trim().toLowerCase() };
    const codeKey = item.studentCode.toLowerCase();
    if (seenCodes.has(codeKey) || seenEmails.has(item.email)) { errors.push({ row: index + 2, message: "Ma sinh vien hoac email bi trung trong file CSV." }); continue; }
    seenCodes.add(codeKey); seenEmails.add(item.email);
    const duplicate = await prisma.student.findFirst({ where: { OR: [{ studentCode: item.studentCode }, { email: item.email }] }, select: { id: true } });
    if (duplicate) { errors.push({ row: index + 2, message: "Ma sinh vien hoac email da ton tai trong he thong." }); continue; }
    try {
      const passwordHash = await bcrypt.hash(item.password, 12);
      const student = await prisma.student.create({ data: { studentCode: item.studentCode, fullName: item.fullName, email: item.email, passwordHash }, select: { studentCode: true, fullName: true } });
      created.push(student);
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && (error as { code?: string }).code === "P2002") errors.push({ row: index + 2, message: "Ma sinh vien hoac email da duoc tao boi mot yeu cau khac." });
      else throw error;
    }
  }
  return res.status(200).json({ message: "Da xu ly file CSV.", summary: { total: rows.data.length, imported: created.length, failed: errors.length }, data: created, errors });
});

router.delete("/:id", async (req, res) => {
  const result = await prisma.student.deleteMany({ where: { id: req.params.id, role: "STUDENT" } });
  if (result.count === 0) {
    return res.status(404).json({ message: "Khong tim thay tai khoan sinh vien." });
  }
  res.json({ message: "Da xoa sinh vien." });
});

export default router;
