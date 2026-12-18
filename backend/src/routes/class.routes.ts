import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";

const router = Router();
router.use(authenticate, requireAdmin);

const classSchema = z.object({
  code: z.string().trim().min(2).max(30),
  name: z.string().trim().min(2).max(120)
});

router.get("/", async (_req, res) => {
  const classes = await prisma.class.findMany({
    include: { _count: { select: { students: true } } },
    orderBy: [{ name: "asc" }, { code: "asc" }]
  });
  return res.json({ data: classes });
});

router.post("/", async (req, res) => {
  const parsed = classSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Ma lop va ten lop phai co it nhat 2 ky tu." });
  const code = parsed.data.code.toUpperCase();
  const duplicate = await prisma.class.findFirst({ where: { code: { equals: code, mode: "insensitive" } }, select: { id: true } });
  if (duplicate) return res.status(409).json({ message: "Ma lop da ton tai." });
  const created = await prisma.class.create({ data: { ...parsed.data, code }, include: { _count: { select: { students: true } } } });
  return res.status(201).json({ message: "Tao lop hoc thanh cong.", data: created });
});


router.post("/bulk", async (req, res) => {
  const rows = z.array(classSchema).min(1).max(500).safeParse(req.body?.rows);
  if (!rows.success) return res.status(400).json({ message: "File phai co tu 1 den 500 dong, moi dong gom ma lop va ten lop hop le." });
  const errors: Array<{ row: number; message: string }> = [];
  const seen = new Set<string>();
  let imported = 0;
  for (let index = 0; index < rows.data.length; index++) {
    const code = rows.data[index].code.toUpperCase();
    const key = code.toLowerCase();
    if (seen.has(key)) { errors.push({ row: index + 2, message: "Ma lop bi trung trong file." }); continue; }
    seen.add(key);
    const duplicate = await prisma.class.findFirst({ where: { code: { equals: code, mode: "insensitive" } }, select: { id: true } });
    if (duplicate) { errors.push({ row: index + 2, message: `Ma lop "${code}" da ton tai trong he thong.` }); continue; }
    try {
      await prisma.class.create({ data: { code, name: rows.data[index].name } });
      imported++;
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") errors.push({ row: index + 2, message: "Ma lop da ton tai." });
      else throw error;
    }
  }
  return res.json({ message: "Da xu ly file danh sach lop.", summary: { total: rows.data.length, imported, failed: errors.length }, errors });
});

router.patch("/:id", async (req, res) => {
  if (!z.string().uuid().safeParse(req.params.id).success) return res.status(400).json({ message: "ID lop hoc khong hop le." });
  const parsed = classSchema.partial().refine(value => Object.keys(value).length > 0).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Thong tin lop hoc khong hop le." });
  const code = parsed.data.code?.toUpperCase();
  if (code) {
    const duplicate = await prisma.class.findFirst({ where: { id: { not: req.params.id }, code: { equals: code, mode: "insensitive" } }, select: { id: true } });
    if (duplicate) return res.status(409).json({ message: "Ma lop da ton tai." });
  }
  try {
    const updated = await prisma.class.update({ where: { id: req.params.id }, data: { ...parsed.data, ...(code ? { code } : {}) }, include: { _count: { select: { students: true } } } });
    return res.json({ message: "Cap nhat lop hoc thanh cong.", data: updated });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") return res.status(404).json({ message: "Khong tim thay lop hoc." });
    throw error;
  }
});

router.delete("/:id", async (req, res) => {
  if (!z.string().uuid().safeParse(req.params.id).success) return res.status(400).json({ message: "ID lop hoc khong hop le." });
  try {
    await prisma.class.delete({ where: { id: req.params.id } });
    return res.json({ message: "Da xoa lop hoc. Sinh vien thuoc lop nay duoc chuyen sang chua phan lop." });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2025") return res.status(404).json({ message: "Khong tim thay lop hoc." });
    throw error;
  }
});

export default router;
