import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate, requireAdmin);

const createStudentSchema = z.object({
  studentCode: z.string().min(2),
  fullName: z.string().min(2),
  email: z.string().email(),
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

router.delete("/:id", async (req, res) => {
  const result = await prisma.student.deleteMany({ where: { id: req.params.id, role: "STUDENT" } });
  if (result.count === 0) {
    return res.status(404).json({ message: "Khong tim thay tai khoan sinh vien." });
  }
  res.json({ message: "Da xoa sinh vien." });
});

export default router;
