export type RulePhase = "BEFORE_ELECTION_OPEN" | "BEFORE_RESULT_PUBLICATION";
export type RuleScope = "GLOBAL" | "GROUP_ONLY";

export const RULE_PHASES: RulePhase[] = [
  "BEFORE_ELECTION_OPEN",
  "BEFORE_RESULT_PUBLICATION"
];

export const RULE_OPERATORS = [
  "EQUALS",
  "NOT_EQUALS",
  "GREATER_THAN",
  "GREATER_THAN_OR_EQUAL",
  "LESS_THAN",
  "LESS_THAN_OR_EQUAL",
  "IN",
  "NOT_IN"
] as const;

export const RULE_FIELDS: Record<RulePhase, Record<string, { label: string; type: "number" }>> = {
  BEFORE_ELECTION_OPEN: {
    "election.candidateCount": { label: "Số lượng ứng viên", type: "number" },
    "election.eligibleVoterCount": { label: "Số cử tri đủ điều kiện", type: "number" },
    "election.durationHours": { label: "Thời lượng cuộc bầu cử (giờ)", type: "number" }
  },
  BEFORE_RESULT_PUBLICATION: {
    "election.participationCount": { label: "Số người đã tham gia", type: "number" },
    "election.eligibleVoterCount": { label: "Số cử tri đủ điều kiện", type: "number" },
    "election.ballotCount": { label: "Tổng số lá phiếu", type: "number" },
    "election.turnoutPercentage": { label: "Tỷ lệ tham gia (%)", type: "number" }
  }
};

export const FIXED_RULES = [
  { code: "F01", name: "Xác thực tài khoản", description: "Yêu cầu phiên đăng nhập hợp lệ.", enforcement: "Backend" },
  { code: "F02", name: "Phân quyền thao tác", description: "Chỉ đúng vai trò mới được thực hiện thao tác tương ứng.", enforcement: "Backend" },
  { code: "F03", name: "Mỗi người một phiếu", description: "Kiểm tra quyền tham gia và ngăn bỏ phiếu trùng bằng transaction và unique constraint.", enforcement: "Backend + PostgreSQL" },
  { code: "F04", name: "Hiệu lực cuộc bầu cử", description: "Chỉ nhận phiếu khi cuộc bầu cử đang mở và nằm trong thời gian cho phép.", enforcement: "Backend" },
  { code: "F05", name: "Không sửa phiếu đã ghi nhận", description: "API không cung cấp thao tác sửa lá phiếu; lịch sử được bảo toàn.", enforcement: "Backend + PostgreSQL" },
  { code: "F06", name: "Toàn vẹn kết quả", description: "Kết quả chỉ hiển thị sau khi đóng và kiểm tra số lượt tham gia khớp số lá phiếu.", enforcement: "Backend + PostgreSQL" },
  { code: "F07", name: "Ứng viên hợp lệ", description: "Ứng viên được chọn phải thuộc đúng cuộc bầu cử.", enforcement: "Backend + PostgreSQL" }
] as const;

export type RuleConditionInput = {
  field: string;
  operator: (typeof RULE_OPERATORS)[number];
  value: unknown;
};

export type RuleEvaluation = {
  ruleId: string;
  code: string;
  name: string;
  passed: boolean;
  message: string;
};

function readContextValue(context: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((current, part) => {
    if (current === null || typeof current !== "object" || !Object.prototype.hasOwnProperty.call(current, part)) {
      return undefined;
    }
    return (current as Record<string, unknown>)[part];
  }, context);
}

function compareCondition(left: unknown, operator: string, right: unknown): boolean {
  // Fail closed: missing context must never satisfy NOT_EQUALS or NOT_IN.
  if (left === undefined || left === null) return false;
  switch (operator) {
    // Rule fields are numeric. Reject malformed persisted snapshots instead of
    // allowing strings, NaN, Infinity, or non-finite list members to satisfy a rule.
    case "EQUALS": return typeof left === "number" && Number.isFinite(left) && typeof right === "number" && Number.isFinite(right) && left === right;
    case "NOT_EQUALS": return typeof left === "number" && Number.isFinite(left) && typeof right === "number" && Number.isFinite(right) && left !== right;
    case "IN": return typeof left === "number" && Number.isFinite(left) && Array.isArray(right) && right.length > 0 && right.every(value => typeof value === "number" && Number.isFinite(value)) && right.includes(left);
    case "NOT_IN": return typeof left === "number" && Number.isFinite(left) && Array.isArray(right) && right.length > 0 && right.every(value => typeof value === "number" && Number.isFinite(value)) && !right.includes(left);
    case "GREATER_THAN":
      return typeof left === "number" && typeof right === "number" && Number.isFinite(left) && Number.isFinite(right) && left > right;
    case "GREATER_THAN_OR_EQUAL":
      return typeof left === "number" && typeof right === "number" && Number.isFinite(left) && Number.isFinite(right) && left >= right;
    case "LESS_THAN":
      return typeof left === "number" && typeof right === "number" && Number.isFinite(left) && Number.isFinite(right) && left < right;
    case "LESS_THAN_OR_EQUAL":
      return typeof left === "number" && typeof right === "number" && Number.isFinite(left) && Number.isFinite(right) && left <= right;
    default: return false;
  }
}

export const MAX_RULE_GROUP_DEPTH = 8;
export const MAX_RULE_GROUP_NODES = 200;
export const MAX_RULE_GROUP_ITEMS = 50;

export function evaluateRuleTree(group: any, context: Record<string, unknown>) {
  const evaluations: RuleEvaluation[] = [];
  let visitedNodes = 0;

  // NOT must not turn an invalid or unevaluable subtree into a passing result.
  // Validate every leaf before applying logical negation.
  const isEvaluableItem = (
    item: any,
    depth: number,
    traversal: { nodes: number } = { nodes: 0 }
  ): boolean => {
    traversal.nodes++;
    if (!item || traversal.nodes > MAX_RULE_GROUP_NODES || depth > MAX_RULE_GROUP_DEPTH) return false;
    const hasRule = Boolean(item.rule);
    const hasChildGroup = Boolean(item.childGroup);
    if (hasRule === hasChildGroup) return false;

    if (hasRule) {
      const rule = item.rule;
      if (!rule.isActive) return true;
      if (!Array.isArray(rule.conditions) || rule.conditions.length === 0) return false;
      return rule.conditions.every((condition: any) => {
        if (!condition || typeof condition.field !== "string" || !RULE_OPERATORS.includes(condition.operator)) return false;
        const actual = readContextValue(context, condition.field);
        if (typeof actual !== "number" || !Number.isFinite(actual)) return false;
        if (condition.operator === "IN" || condition.operator === "NOT_IN") {
          return Array.isArray(condition.value) &&
            condition.value.length > 0 &&
            condition.value.every((value: unknown) => typeof value === "number" && Number.isFinite(value));
        }
        return typeof condition.value === "number" && Number.isFinite(condition.value);
      });
    }

    return item.childGroup ? isEvaluableGroup(item.childGroup, depth + 1, traversal) : false;
  };

  const isEvaluableGroup = (
    current: any,
    depth: number,
    traversal: { nodes: number }
  ): boolean => {
    traversal.nodes++;
    if (!current || traversal.nodes > MAX_RULE_GROUP_NODES || depth > MAX_RULE_GROUP_DEPTH) return false;
    if (!["AND", "OR", "NOT", "SEQUENCE"].includes(current.operator)) return false;
    if (!Array.isArray(current.items) || current.items.length === 0 || current.items.length > MAX_RULE_GROUP_ITEMS) return false;
    if (current.operator === "NOT" && current.items.length !== 1) return false;
    return current.items.every((item: any) => isEvaluableItem(item, depth, traversal));
  };

  const evaluateItem = (item: any, depth: number): boolean => {
    visitedNodes++;
    if (visitedNodes > MAX_RULE_GROUP_NODES || depth > MAX_RULE_GROUP_DEPTH || !item) return false;
    const hasRule = Boolean(item.rule);
    const hasChildGroup = Boolean(item.childGroup);
    if (hasRule === hasChildGroup) return false;
    if (hasRule) {
      const rule = item.rule;
      if (!rule.isActive) return true;
      const conditions = [...(rule.conditions || [])].sort((a, b) => a.conditionOrder - b.conditionOrder);
      const passed = conditions.length > 0 && conditions.every((condition: any) =>
        compareCondition(readContextValue(context, condition.field), condition.operator, condition.value)
      );
      evaluations.push({
        ruleId: rule.id,
        code: rule.code,
        name: rule.name,
        passed,
        message: passed ? "Điều kiện được đáp ứng." : rule.failureMessage
      });
      return passed;
    }
    return item.childGroup ? evaluateGroup(item.childGroup, depth + 1) : false;
  };

  const evaluateGroup = (current: any, depth = 1): boolean => {
    if (!current || depth > MAX_RULE_GROUP_DEPTH) return false;
    visitedNodes++;
    if (visitedNodes > MAX_RULE_GROUP_NODES) return false;
    const sourceItems = current.items;
    if (!Array.isArray(sourceItems) || sourceItems.length === 0 || sourceItems.length > MAX_RULE_GROUP_ITEMS) return false;
    const items = [...sourceItems].sort((a, b) => a.executionOrder - b.executionOrder);
    if (current.operator === "NOT") {
      if (items.length !== 1 || !isEvaluableItem(items[0], depth)) return false;
      return !evaluateItem(items[0], depth);
    }
    if (current.operator === "OR") return items.some(item => evaluateItem(item, depth));
    if (current.operator === "SEQUENCE") {
      for (const item of items) if (!evaluateItem(item, depth)) return false;
      return true;
    }
    if (current.operator !== "AND") return false;
    return items.every(item => evaluateItem(item, depth));
  };

  const passed = evaluateGroup(group);
  return {
    passed,
    evaluations,
    message: passed ? "Tất cả điều kiện của nhóm luật đã được đáp ứng." : "Có điều kiện luật không được đáp ứng."
  };
}

export async function loadRuleGroupTree(
  db: any,
  groupId: string,
  ancestors: string[] = [],
  traversal: { nodes: number } = { nodes: 0 }
): Promise<any> {
  if (ancestors.includes(groupId)) throw new Error("Phát hiện vòng lặp trong liên kết nhóm luật.");
  if (ancestors.length >= MAX_RULE_GROUP_DEPTH) {
    throw new Error(`Nhóm luật vượt quá độ sâu tối đa ${MAX_RULE_GROUP_DEPTH} cấp.`);
  }
  traversal.nodes++;
  if (traversal.nodes > MAX_RULE_GROUP_NODES) {
    throw new Error(`Cấu trúc nhóm luật vượt quá ${MAX_RULE_GROUP_NODES} nhóm.`);
  }
  const group = await db.ruleGroup.findUnique({
    where: { id: groupId },
    include: {
      items: {
        orderBy: { executionOrder: "asc" },
        include: { rule: { include: { conditions: { orderBy: { conditionOrder: "asc" } } } } }
      }
    }
  });
  if (!group) return null;
  if (!RULE_PHASES.includes(group.phase)) {
    throw new Error("Nhóm luật có giai đoạn không hợp lệ.");
  }
  if (!["AND", "OR", "NOT", "SEQUENCE"].includes(group.operator)) {
    throw new Error("Nhóm luật có toán tử không hợp lệ.");
  }
  if (!Array.isArray(group.items) || group.items.length > MAX_RULE_GROUP_ITEMS) {
    throw new Error(`Mỗi nhóm luật chỉ được chứa tối đa ${MAX_RULE_GROUP_ITEMS} mục.`);
  }
  if (group.operator === "NOT" && group.items.length !== 1) {
    throw new Error("Nhóm NOT phải chứa đúng một mục.");
  }

  for (const item of group.items) {
    const hasRule = typeof item?.ruleId === "string";
    const hasChildGroup = typeof item?.childGroupId === "string";
    if (!item || hasRule === hasChildGroup) {
      throw new Error("Mục nhóm luật phải liên kết chính xác một luật hoặc một nhóm con.");
    }
    if (hasRule && (!item.rule || item.rule.phase !== group.phase)) {
      throw new Error("Luật trong nhóm không tồn tại hoặc khác giai đoạn áp dụng.");
    }
    if (hasChildGroup && item.rule) {
      throw new Error("Mục nhóm luật không được đồng thời chứa luật và nhóm con.");
    }
  }

  const nextAncestors = [...ancestors, groupId];
  const items = await Promise.all(group.items.map(async (item: any) => ({
    ...item,
    childGroup: item.childGroupId
      ? await loadRuleGroupTree(db, item.childGroupId, nextAncestors, traversal)
      : null
  })));
  const usableItems = items.filter((item: any) => !item.rule || (item.rule.scope === "GROUP_ONLY" && item.rule.isActive && !item.rule.deletedAt));
  return { ...group, items: usableItems };
}


export async function validateRuleGroupStructure(
  db: any,
  rootGroupId: string,
  replacementItems: Array<{ childGroupId?: string }>
): Promise<string | null> {
  let visitedGroups = 0;

  const visit = async (
    groupId: string,
    ancestors: string[],
    depth: number,
    rootItems?: Array<{ childGroupId?: string }>
  ): Promise<string | null> => {
    if (ancestors.includes(groupId)) return "Phát hiện vòng lặp trong liên kết nhóm luật.";
    if (depth > MAX_RULE_GROUP_DEPTH) {
      return `Cấu trúc nhóm luật vượt quá độ sâu tối đa ${MAX_RULE_GROUP_DEPTH} cấp.`;
    }

    visitedGroups++;
    if (visitedGroups > MAX_RULE_GROUP_NODES) {
      return `Cấu trúc nhóm luật vượt quá ${MAX_RULE_GROUP_NODES} nhóm.`;
    }

    let childItems = rootItems;
    if (!childItems) {
      const group = await db.ruleGroup.findUnique({
        where: { id: groupId },
        select: { items: { select: { childGroupId: true } } }
      });
      if (!group) return "Không tìm thấy nhóm con trong cấu trúc nhóm luật.";
      childItems = group.items;
    }

    if (!Array.isArray(childItems) || childItems.length > MAX_RULE_GROUP_ITEMS) {
      return `Mỗi nhóm luật chỉ được chứa tối đa ${MAX_RULE_GROUP_ITEMS} mục.`;
    }

    const nextAncestors = [...ancestors, groupId];
    for (const item of childItems) {
      if (!item || (item.childGroupId !== null && item.childGroupId !== undefined && typeof item.childGroupId !== "string")) {
        return "Mục liên kết nhóm luật không hợp lệ.";
      }
      if (item.childGroupId) {
        const error = await visit(item.childGroupId, nextAncestors, depth + 1);
        if (error) return error;
      }
    }
    return null;
  };

  return visit(rootGroupId, [], 1, replacementItems);
}

export async function evaluateElectionRules(
  db: any,
  electionId: string,
  phase: RulePhase,
  context: Record<string, unknown>
) {
  const ruleSet = await db.electionRuleSet.findUnique({
    where: { electionId },
    include: { versions: { orderBy: { version: "desc" }, take: 1 } }
  });

  let group: any = null;
  let globalRules: any[] = [];
  if (ruleSet?.isLocked && ruleSet.versions?.[0]) {
    const snapshot = ruleSet.versions[0].snapshot as Record<string, any>;
    const phaseSnapshot = snapshot[phase];
    if (phaseSnapshot && Object.prototype.hasOwnProperty.call(phaseSnapshot, "globalRules")) {
      group = phaseSnapshot.group || null;
      globalRules = phaseSnapshot.globalRules || [];
    } else {
      // Backward compatibility with snapshots created before global rule support.
      group = phaseSnapshot || null;
    }
  } else {
    const groupId = phase === "BEFORE_ELECTION_OPEN" ? ruleSet?.openGroupId : ruleSet?.resultGroupId;
    if (groupId) group = await loadRuleGroupTree(db, groupId);
    globalRules = await db.rule.findMany({
      where: { phase, scope: "GLOBAL", isActive: true, deletedAt: null },
      include: { conditions: { orderBy: { conditionOrder: "asc" } } },
      orderBy: { createdAt: "asc" }
    });
  }

  const groupResult = group
    ? evaluateRuleTree(group, context)
    : { passed: true, message: "Không có nhóm luật riêng áp dụng.", evaluations: [] as RuleEvaluation[] };
  const globalResult = globalRules.length > 0
    ? evaluateRuleTree({
        operator: "AND",
        items: globalRules.map((rule, executionOrder) => ({ rule, executionOrder }))
      }, context)
    : { passed: true, message: "Không có luật toàn cục đang bật.", evaluations: [] as RuleEvaluation[] };

  const evaluations = [...globalResult.evaluations, ...groupResult.evaluations];
  const passed = globalResult.passed && groupResult.passed;
  if (evaluations.length > 0) {
    // Một lần worker có thể đánh giá lại cùng bộ dữ liệu sau mỗi chu kỳ.
    // Chỉ ghi một bản ghi cho mỗi luật/giai đoạn/kết quả/ngữ cảnh giống hệt.
    // Worker và API mở thủ công đều khóa hàng Election trước khi đánh giá.
    const contextSnapshot = JSON.parse(JSON.stringify(context)) as Record<string, unknown>;
    const existingExecutions = await db.ruleExecution.findMany({
      where: { electionId, ruleSetId: ruleSet?.id || null, ruleId: { in: [...new Set(evaluations.map(item => item.ruleId))] }, phase, context: { equals: contextSnapshot } },
      select: { ruleId: true, passed: true, message: true }
    });
    const pendingKeys = new Set(existingExecutions.map((item: { ruleId: string | null; passed: boolean; message: string }) =>
      `${item.ruleId ?? ""}: ${item.passed}: ${item.message}`
    ));
    const missingEvaluations = evaluations.filter(item => {
      const key = `${item.ruleId}: ${item.passed}: ${item.message}`;
      if (pendingKeys.has(key)) return false;
      pendingKeys.add(key);
      return true;
    });
    if (missingEvaluations.length > 0) {
      await db.ruleExecution.createMany({
        data: missingEvaluations.map(item => ({
          electionId,
          ruleSetId: ruleSet?.id || null,
          ruleId: item.ruleId,
          phase,
          passed: item.passed,
          message: item.message,
          context: contextSnapshot
        }))
      });
    }
  }
  return {
    passed,
    evaluations,
    message: passed
      ? "Tất cả luật toàn cục và luật theo nhóm đã được đáp ứng."
      : "Có ít nhất một luật toàn cục hoặc luật theo nhóm không được đáp ứng."
  };
}

export async function lockElectionRules(db: any, electionId: string): Promise<boolean> {
  let ruleSet = await db.electionRuleSet.findUnique({ where: { electionId } });
  if (!ruleSet) {
    ruleSet = await db.electionRuleSet.create({ data: { electionId } });
  }
  if (ruleSet.isLocked) return false;

  const [openGroup, resultGroup, openGlobalRules, resultGlobalRules] = await Promise.all([
    ruleSet.openGroupId ? loadRuleGroupTree(db, ruleSet.openGroupId) : null,
    ruleSet.resultGroupId ? loadRuleGroupTree(db, ruleSet.resultGroupId) : null,
    db.rule.findMany({
      where: { phase: "BEFORE_ELECTION_OPEN", scope: "GLOBAL", isActive: true, deletedAt: null },
      include: { conditions: { orderBy: { conditionOrder: "asc" } } },
      orderBy: { createdAt: "asc" }
    }),
    db.rule.findMany({
      where: { phase: "BEFORE_RESULT_PUBLICATION", scope: "GLOBAL", isActive: true, deletedAt: null },
      include: { conditions: { orderBy: { conditionOrder: "asc" } } },
      orderBy: { createdAt: "asc" }
    })
  ]);
  const snapshot = JSON.parse(JSON.stringify({
    BEFORE_ELECTION_OPEN: { group: openGroup, globalRules: openGlobalRules },
    BEFORE_RESULT_PUBLICATION: { group: resultGroup, globalRules: resultGlobalRules }
  }));

  await db.ruleVersion.create({
    data: {
      ruleSetId: ruleSet.id,
      version: ruleSet.version,
      snapshot
    }
  });
  await db.electionRuleSet.update({
    where: { id: ruleSet.id },
    data: { isLocked: true, lockedAt: new Date() }
  });
  return true;
}
