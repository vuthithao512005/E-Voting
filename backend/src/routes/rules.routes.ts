import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/database.js";
import { authenticate, requireAdmin } from "../middleware/auth.middleware.js";
import {
  FIXED_RULES,
  RULE_FIELDS,
  RULE_OPERATORS,
  RULE_PHASES,
  MAX_RULE_GROUP_DEPTH,
  MAX_RULE_GROUP_NODES,
  loadRuleGroupTree,
  evaluateRuleTree,
  validateRuleGroupStructure,
  type RulePhase
} from "../modules/rules/rule-engine.js";

const router = Router();
const phaseSchema = z.enum(["BEFORE_ELECTION_OPEN", "BEFORE_RESULT_PUBLICATION"]);
const scopeSchema = z.enum(["GLOBAL", "GROUP_ONLY"]);
const operatorSchema = z.enum(RULE_OPERATORS);
const scalar = z.union([z.string(), z.number().finite(), z.boolean()]);
const conditionSchema = z.object({
  field: z.string().min(1),
  operator: operatorSchema,
  value: z.union([scalar, z.array(scalar)])
});

function validConditions(phase: RulePhase, conditions: Array<{ field: string; operator: string; value: unknown }>) {
  for (const condition of conditions) {
    const field = RULE_FIELDS[phase][condition.field];
    if (!field) return `Trường dữ liệu "${condition.field}" không được hỗ trợ ở giai đoạn này.`;
    if (condition.operator === "IN" || condition.operator === "NOT_IN") {
      if (!Array.isArray(condition.value) || condition.value.length === 0) return "Toán tử IN/NOT_IN cần một danh sách giá trị.";
      if (condition.value.some(value => typeof value !== "number" || !Number.isFinite(value))) return "Các giá trị so sánh hiện phải là số.";
    } else if (typeof condition.value !== "number" || !Number.isFinite(condition.value)) {
      return "Giá trị điều kiện phải là một số hợp lệ.";
    }
  }
  return null;
}

async function groupContains(
  db: any,
  startId: string,
  targetId: string,
  visited = new Set<string>(),
  depth = 1,
  traversal = { nodes: 0 }
): Promise<boolean> {
  if (startId === targetId) return true;
  // Fail closed if stored data is already oversized or deeply nested.
  // Returning true prevents the proposed link from being saved.
  if (depth > MAX_RULE_GROUP_DEPTH || traversal.nodes >= MAX_RULE_GROUP_NODES) return true;
  if (visited.has(startId)) return false;
  visited.add(startId);
  traversal.nodes++;
  const children = await db.ruleGroupItem.findMany({
    where: { groupId: startId, childGroupId: { not: null } },
    select: { childGroupId: true }
  });
  for (const child of children) {
    if (child.childGroupId && await groupContains(db, child.childGroupId, targetId, visited, depth + 1, traversal)) return true;
  }
  return false;
}

router.use(authenticate, requireAdmin);

router.get("/catalog", async (_req, res) => {
  const dynamicRules = await prisma.rule.findMany({
    include: { conditions: { orderBy: { conditionOrder: "asc" } } },
    orderBy: { createdAt: "desc" }
  });
  return res.json({
    fixedRules: FIXED_RULES,
    dynamicRules,
    phases: RULE_PHASES,
    fields: RULE_FIELDS,
    operators: RULE_OPERATORS
  });
});

router.get("/", async (_req, res) => {
  const data = await prisma.rule.findMany({
    include: { conditions: { orderBy: { conditionOrder: "asc" } } },
    orderBy: { createdAt: "desc" }
  });
  return res.json({ data });
});

router.post("/", async (req, res) => {
  const schema = z.object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9_]{2,30}$/),
    name: z.string().trim().min(3).max(120),
    description: z.string().trim().max(1000).optional(),
    phase: phaseSchema,
    scope: scopeSchema.default("GLOBAL"),
    failureMessage: z.string().trim().min(3).max(500),
    conditions: z.array(conditionSchema).min(1).max(10)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Thông tin luật không hợp lệ.", errors: parsed.error.flatten() });
  const invalid = validConditions(parsed.data.phase, parsed.data.conditions);
  if (invalid) return res.status(400).json({ message: invalid });

  const duplicate = await prisma.rule.findUnique({ where: { code: parsed.data.code }, select: { id: true } });
  if (duplicate) return res.status(409).json({ message: "Mã luật đã tồn tại." });

  const rule = await prisma.rule.create({
    data: {
      code: parsed.data.code,
      name: parsed.data.name,
      description: parsed.data.description,
      phase: parsed.data.phase,
      scope: parsed.data.scope,
      failureMessage: parsed.data.failureMessage,
      conditions: {
        create: parsed.data.conditions.map((condition, index) => ({
          field: condition.field,
          operator: condition.operator,
          value: condition.value as any,
          conditionOrder: index
        }))
      }
    },
    include: { conditions: { orderBy: { conditionOrder: "asc" } } }
  });
  return res.status(201).json({ message: "Đã tạo luật động.", data: rule });
});


router.post("/bulk", async (req, res) => {
  const rows = z.array(z.unknown()).max(500).safeParse(req.body?.rows);
  if (!rows.success || rows.data.length === 0) {
    return res.status(400).json({ message: "File CSV phải có từ 1 đến 500 dòng dữ liệu." });
  }
  const errors: Array<{ row: number; message: string }> = [];
  const created: Array<{ code: string; name: string }> = [];
  const seenCodes = new Set<string>();

  for (let index = 0; index < rows.data.length; index++) {
    const schema = z.object({
      code: z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9_]{2,30}$/),
      name: z.string().trim().min(3).max(120),
      phase: phaseSchema,
      scope: scopeSchema.default("GROUP_ONLY"),
      field: z.string().min(1),
      operator: operatorSchema,
      value: z.number().finite(),
      failureMessage: z.string().trim().min(3).max(500),
      description: z.string().trim().max(1000).optional().or(z.literal(""))
    });
    const parsed = schema.safeParse(rows.data[index]);
    if (!parsed.success) {
      errors.push({ row: index + 2, message: "Thiếu hoặc sai mã luật, tên, phạm vi áp dụng, giai đoạn, trường, toán tử, giá trị hoặc thông báo." });
      continue;
    }
    const item = parsed.data;
    const codeKey = item.code.toUpperCase();
    if (seenCodes.has(codeKey)) {
      errors.push({ row: index + 2, message: "Mã luật bị trùng trong file CSV." });
      continue;
    }
    seenCodes.add(codeKey);
    const condition = { field: item.field, operator: item.operator, value: item.value };
    const invalid = validConditions(item.phase, [condition]);
    if (invalid) { errors.push({ row: index + 2, message: invalid }); continue; }
    const duplicate = await prisma.rule.findUnique({ where: { code: item.code }, select: { id: true } });
    if (duplicate) { errors.push({ row: index + 2, message: "Mã luật đã tồn tại trong hệ thống." }); continue; }

    try {
      await prisma.rule.create({
        data: {
          code: item.code, name: item.name, description: item.description || undefined,
          phase: item.phase, scope: item.scope, failureMessage: item.failureMessage,
          conditions: { create: [{ field: item.field, operator: item.operator, value: item.value as any, conditionOrder: 0 }] }
        }
      });
      created.push({ code: item.code, name: item.name });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        errors.push({ row: index + 2, message: "Mã luật vừa được tạo bởi một yêu cầu khác." });
      } else throw error;
    }
  }
  return res.json({ message: "Đã xử lý danh sách luật.", summary: { total: rows.data.length, imported: created.length, failed: errors.length }, data: created, errors });
});

router.patch("/:id", async (req, res) => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!z.string().uuid().safeParse(id).success) return res.status(400).json({ message: "ID luật không hợp lệ." });
  const schema = z.object({
    name: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    failureMessage: z.string().trim().min(3).max(500).optional(),
    isActive: z.boolean().optional(),
    scope: scopeSchema.optional()
  }).refine(value => Object.keys(value).length > 0);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dữ liệu cập nhật không hợp lệ." });
  const existing = await prisma.rule.findUnique({ where: { id }, select: { id: true, deletedAt: true } });
  if (!existing) return res.status(404).json({ message: "Không tìm thấy luật." });
  if (existing.deletedAt) return res.status(409).json({ message: "Luật đã được xóa mềm. Hãy khôi phục trước khi chỉnh sửa." });
  const data = await prisma.rule.update({
    where: { id },
    data: parsed.data,
    include: { conditions: { orderBy: { conditionOrder: "asc" } } }
  });
  return res.json({ message: "Đã cập nhật luật.", data });
});

router.delete("/:id", async (req, res) => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!z.string().uuid().safeParse(id).success) return res.status(400).json({ message: "ID luật không hợp lệ." });
  const existing = await prisma.rule.findUnique({ where: { id }, select: { id: true, deletedAt: true } });
  if (!existing) return res.status(404).json({ message: "Không tìm thấy luật." });
  if (existing.deletedAt) return res.status(409).json({ message: "Luật đã được xóa trước đó." });
  await prisma.rule.update({ where: { id }, data: { isActive: false, deletedAt: new Date() } });
  return res.json({ message: "Đã xóa mềm luật. Luật ngừng áp dụng; dữ liệu và lịch sử thực thi được giữ nguyên." });
});

router.post("/:id/restore", async (req, res) => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!z.string().uuid().safeParse(id).success) return res.status(400).json({ message: "ID luật không hợp lệ." });
  const existing = await prisma.rule.findUnique({ where: { id }, select: { id: true, deletedAt: true } });
  if (!existing) return res.status(404).json({ message: "Không tìm thấy luật." });
  if (!existing.deletedAt) return res.status(409).json({ message: "Luật chưa bị xóa." });
  const data = await prisma.rule.update({ where: { id }, data: { deletedAt: null, isActive: false } });
  return res.json({ message: "Đã khôi phục luật ở trạng thái tắt. Admin có thể bật lại khi cần.", data });
});

router.get("/groups", async (_req, res) => {
  const data = await prisma.ruleGroup.findMany({
    include: {
      items: {
        orderBy: { executionOrder: "asc" },
        include: {
          rule: { select: { id: true, code: true, name: true, phase: true, isActive: true, scope: true, deletedAt: true } },
          childGroup: { select: { id: true, name: true, phase: true, operator: true } }
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });
  return res.json({ data });
});

router.post("/groups", async (req, res) => {
  const schema = z.object({
    name: z.string().trim().min(3).max(120),
    phase: phaseSchema,
    operator: z.enum(["AND", "OR", "NOT", "SEQUENCE"])
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Thông tin nhóm luật không hợp lệ." });
  const group = await prisma.ruleGroup.create({ data: parsed.data });
  return res.status(201).json({ message: "Đã tạo nhóm luật.", data: group });
});

router.put("/groups/:id/items", async (req, res) => {
  const groupId = typeof req.params.id === "string" ? req.params.id : "";
  if (!z.string().uuid().safeParse(groupId).success) return res.status(400).json({ message: "ID nhóm luật không hợp lệ." });
  const schema = z.object({
    items: z.array(z.object({
      ruleId: z.string().uuid().optional(),
      childGroupId: z.string().uuid().optional()
    }).refine(item => Boolean(item.ruleId) !== Boolean(item.childGroupId), "Mỗi mục phải là một luật hoặc một nhóm con.")).min(1).max(50)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Danh sách liên kết luật không hợp lệ.", errors: parsed.error.flatten() });
  const group = await prisma.ruleGroup.findUnique({ where: { id: groupId } });
  if (!group) return res.status(404).json({ message: "Không tìm thấy nhóm luật." });
  if (group.operator === "NOT" && parsed.data.items.length !== 1) return res.status(400).json({ message: "Nhóm NOT chỉ được chứa đúng một mục." });

  for (const item of parsed.data.items) {
    if (item.ruleId) {
      const rule = await prisma.rule.findUnique({ where: { id: item.ruleId }, select: { phase: true, deletedAt: true, scope: true } });
      if (!rule || rule.deletedAt || rule.scope !== "GROUP_ONLY" || rule.phase !== group.phase) return res.status(400).json({ message: "Chỉ được thêm luật GROUP_ONLY chưa xóa và đúng giai đoạn vào nhóm." });
    } else if (item.childGroupId) {
      const child = await prisma.ruleGroup.findUnique({ where: { id: item.childGroupId }, select: { phase: true } });
      if (!child || child.phase !== group.phase) return res.status(400).json({ message: "Nhóm con không tồn tại hoặc khác giai đoạn." });
      if (await groupContains(prisma, item.childGroupId, groupId)) return res.status(400).json({ message: "Liên kết sẽ tạo vòng lặp nhóm luật." });
    }
  }

  const structureError = await validateRuleGroupStructure(prisma, groupId, parsed.data.items);
  if (structureError) return res.status(400).json({ message: structureError });

  const uniqueTargets = parsed.data.items.map(item => item.ruleId || item.childGroupId);
  if (new Set(uniqueTargets).size !== uniqueTargets.length) return res.status(400).json({ message: "Không thêm trùng luật hoặc nhóm con." });

  const result = await prisma.$transaction(async tx => {
    await tx.ruleGroupItem.deleteMany({ where: { groupId } });
    await tx.ruleGroupItem.createMany({
      data: parsed.data.items.map((item, executionOrder) => ({
        groupId,
        ruleId: item.ruleId || null,
        childGroupId: item.childGroupId || null,
        executionOrder
      }))
    });
    return tx.ruleGroup.findUnique({
      where: { id: groupId },
      include: { items: { orderBy: { executionOrder: "asc" }, include: { rule: true, childGroup: true } } }
    });
  });
  return res.json({ message: "Đã cập nhật thứ tự và liên kết nhóm luật.", data: result });
});

router.get("/elections/:id", async (req, res) => {
  const electionId = typeof req.params.id === "string" ? req.params.id : "";
  if (!z.string().uuid().safeParse(electionId).success) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const election = await prisma.election.findUnique({ where: { id: electionId }, select: { id: true } });
  if (!election) return res.status(404).json({ message: "Không tìm thấy cuộc bầu cử." });
  const ruleSet = await prisma.electionRuleSet.findUnique({ where: { electionId } });
  if (!ruleSet) return res.json({ data: null });
  let openGroup: any = null;
  let resultGroup: any = null;
  if (ruleSet.isLocked) {
    const version = await prisma.ruleVersion.findFirst({
      where: { ruleSetId: ruleSet.id },
      orderBy: { version: "desc" }
    });
    const snapshot = version?.snapshot as Record<string, unknown> | undefined;
    openGroup = snapshot?.BEFORE_ELECTION_OPEN || null;
    resultGroup = snapshot?.BEFORE_RESULT_PUBLICATION || null;
  } else {
    [openGroup, resultGroup] = await Promise.all([
      ruleSet.openGroupId ? loadRuleGroupTree(prisma, ruleSet.openGroupId) : null,
      ruleSet.resultGroupId ? loadRuleGroupTree(prisma, ruleSet.resultGroupId) : null
    ]);
  }
  return res.json({ data: { ...ruleSet, openGroup, resultGroup } });
});

router.put("/elections/:id", async (req, res) => {
  const electionId = typeof req.params.id === "string" ? req.params.id : "";
  if (!z.string().uuid().safeParse(electionId).success) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const schema = z.object({
    openGroupId: z.string().uuid().nullable(),
    resultGroupId: z.string().uuid().nullable()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Cấu hình bộ luật không hợp lệ." });

  const election = await prisma.election.findUnique({
    where: { id: electionId },
    select: { id: true, status: true, _count: { select: { ballots: true, participations: true } } }
  });
  if (!election) return res.status(404).json({ message: "Không tìm thấy cuộc bầu cử." });
  if (election.status === "OPEN" || election.status === "CLOSED" || election._count.ballots > 0 || election._count.participations > 0) {
    return res.status(409).json({ message: "Không thể thay đổi bộ luật sau khi cuộc bầu cử bắt đầu hoặc đã phát sinh phiếu." });
  }

  for (const [groupId, phase] of [
    [parsed.data.openGroupId, "BEFORE_ELECTION_OPEN"],
    [parsed.data.resultGroupId, "BEFORE_RESULT_PUBLICATION"]
  ] as const) {
    if (!groupId) continue;
    const group = await prisma.ruleGroup.findUnique({ where: { id: groupId }, select: { phase: true } });
    if (!group || group.phase !== phase) return res.status(400).json({ message: "Nhóm luật không đúng giai đoạn áp dụng." });
  }

  const current = await prisma.electionRuleSet.findUnique({ where: { electionId } });
  if (current?.isLocked) return res.status(409).json({ message: "Bộ luật đã được khóa và không thể thay đổi." });
  const data = {
    openGroupId: parsed.data.openGroupId,
    resultGroupId: parsed.data.resultGroupId
  };
  const saved = await prisma.electionRuleSet.upsert({
    where: { electionId },
    create: { electionId, ...data },
    update: { ...data, version: { increment: 1 } }
  });
  return res.json({ message: "Đã gắn bộ luật vào cuộc bầu cử.", data: saved });
});

router.post("/test", async (req, res) => {
  const schema = z.object({
    groupId: z.string().uuid(),
    context: z.record(z.string(), z.unknown())
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ message: "Dữ liệu kiểm thử không hợp lệ." });
  const group = await loadRuleGroupTree(prisma, parsed.data.groupId);
  if (!group) return res.status(404).json({ message: "Không tìm thấy nhóm luật." });
  const result = evaluateRuleTree(group, parsed.data.context);
  return res.json({ data: result });
});

router.get("/executions", async (req, res) => {
  const electionId = typeof req.query.electionId === "string" ? req.query.electionId : undefined;
  if (electionId && !z.string().uuid().safeParse(electionId).success) return res.status(400).json({ message: "ID cuộc bầu cử không hợp lệ." });
  const data = await prisma.ruleExecution.findMany({
    where: electionId ? { electionId } : {},
    include: { rule: { select: { code: true, name: true } }, election: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
    take: 100
  });
  return res.json({ data });
});

export default router;
