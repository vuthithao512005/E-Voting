import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

const loginSchema = z.object({
  studentCode: z.string().min(1),
  password: z.string().min(1)
});

router.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Du lieu dang nhap khong hop le." });
  }

  const { password } = parsed.data;
  const studentCode = parsed.data.studentCode.trim().toUpperCase();
  const student = await prisma.student.findUnique({ where: { studentCode } });

  if (!student || !(await bcrypt.compare(password, student.passwordHash))) {
    return res.status(401).json({ message: "Ma sinh vien hoac mat khau khong dung." });
  }

  const token = jwt.sign(
    {
      studentCode: student.studentCode,
      role: student.role
    },
    env.JWT_SECRET,
    {
      subject: student.id,
      expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"]
    }
  );

  return res.json({
    message: "Dang nhap thanh cong.",
    token,
    user: {
      id: student.id,
      studentCode: student.studentCode,
      fullName: student.fullName,
      email: student.email,
      role: student.role
    }
  });
});

router.get("/me", authenticate, async (req, res) => {
  const student = await prisma.student.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      studentCode: true,
      fullName: true,
      email: true,
      role: true
    }
  });

  if (!student) return res.status(404).json({ message: "Khong tim thay tai khoan." });
  return res.json({ user: student });
});

export default router;
