import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { loginRateLimiter } from "../middleware/rate-limit.middleware.js";

const router = Router();

const loginSchema = z.object({
  studentCode: z.string().min(1),
  password: z.string().min(1)
});

router.post("/login", loginRateLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Du lieu dang nhap khong hop le." });
  }

  const { password } = parsed.data;
  const studentCode = parsed.data.studentCode.trim();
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


const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase())
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128)
});

router.patch("/me/profile", authenticate, async (req, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Họ tên hoặc email không hợp lệ." });

  const duplicate = await prisma.student.findFirst({
    where: { email: { equals: parsed.data.email, mode: "insensitive" }, id: { not: req.user!.id } },
    select: { id: true }
  });
  if (duplicate) return res.status(409).json({ message: "Email này đã được sử dụng bởi tài khoản khác." });

  try {
    const student = await prisma.student.update({
      where: { id: req.user!.id },
      data: parsed.data,
      select: { id: true, studentCode: true, fullName: true, email: true, role: true }
    });
    return res.json({ message: "Cập nhật hồ sơ thành công.", user: student });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return res.status(409).json({ message: "Email này đã được sử dụng bởi tài khoản khác." });
    }
    throw error;
  }
});

router.patch("/me/password", authenticate, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 8 ký tự." });

  const student = await prisma.student.findUnique({
    where: { id: req.user!.id },
    select: { id: true, passwordHash: true }
  });
  if (!student) return res.status(404).json({ message: "Không tìm thấy tài khoản." });
  if (!(await bcrypt.compare(parsed.data.currentPassword, student.passwordHash))) {
    return res.status(400).json({ message: "Mật khẩu hiện tại không chính xác." });
  }
  if (await bcrypt.compare(parsed.data.newPassword, student.passwordHash)) {
    return res.status(400).json({ message: "Mật khẩu mới phải khác mật khẩu hiện tại." });
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.student.update({ where: { id: student.id }, data: { passwordHash } });
  return res.json({ message: "Đổi mật khẩu thành công. Hãy sử dụng mật khẩu mới ở lần đăng nhập tiếp theo." });
});

router.get("/me", authenticate, async (req, res) => {
  const databaseStartedAt = process.hrtime.bigint();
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
  const databaseDurationMs = Number(process.hrtime.bigint() - databaseStartedAt) / 1_000_000;
  const existingTiming = res.getHeader("Server-Timing");
  const timingValue = existingTiming ? `${String(existingTiming)}, ` : "";
  res.setHeader("Server-Timing", `${timingValue}database;dur=${databaseDurationMs.toFixed(2)}`);

  if (!student) return res.status(404).json({ message: "Khong tim thay tai khoan." });
  return res.json({ user: student });
});

export default router;
