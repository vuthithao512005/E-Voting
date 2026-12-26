import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateElectionRules,
  evaluateRuleTree,
  lockElectionRules,
  loadRuleGroupTree,
  validateRuleGroupStructure
} from "../src/modules/rules/rule-engine.js";

const passingRule = {
  id: "rule-1",
  code: "RULE001",
  name: "Toi thieu ung vien",
  isActive: true,
  phase: "BEFORE_ELECTION_OPEN",
  scope: "GROUP_ONLY",
  failureMessage: "So ung vien chua dat.",
  conditions: [
    { field: "election.candidateCount", operator: "GREATER_THAN_OR_EQUAL", value: 2, conditionOrder: 0 }
  ]
};

const failingRule = {
  ...passingRule,
  id: "rule-2",
  code: "RULE002",
  failureMessage: "Can it nhat 3 ung vien.",
  conditions: [
    { field: "election.candidateCount", operator: "GREATER_THAN_OR_EQUAL", value: 3, conditionOrder: 0 }
  ]
};

const ruleItem = (rule, executionOrder = 0) => ({
  executionOrder,
  ruleId: rule?.id || null,
  childGroupId: null,
  rule,
  childGroup: null
});

test("AND group passes only when every rule passes", () => {
  const result = evaluateRuleTree({
    operator: "AND",
    items: [ruleItem(passingRule), ruleItem(failingRule, 1)]
  }, { election: { candidateCount: 2 } });

  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 2);
  assert.equal(result.evaluations[1].message, "Can it nhat 3 ung vien.");
});

test("OR group passes when at least one rule passes", () => {
  const result = evaluateRuleTree({
    operator: "OR",
    items: [ruleItem(failingRule), ruleItem(passingRule, 1)]
  }, { election: { candidateCount: 2 } });

  assert.equal(result.passed, true);
});

test("NOT group inverts exactly one child result", () => {
  const result = evaluateRuleTree({
    operator: "NOT",
    items: [ruleItem(failingRule)]
  }, { election: { candidateCount: 2 } });

  assert.equal(result.passed, true);
});

test("SEQUENCE stops at the first failed rule", () => {
  const result = evaluateRuleTree({
    operator: "SEQUENCE",
    items: [ruleItem(failingRule), ruleItem(passingRule, 1)]
  }, { election: { candidateCount: 2 } });

  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 1);
});

test("missing context fails closed, including NOT_EQUALS", () => {
  const rule = {
    ...passingRule,
    conditions: [
      { field: "election.unknown", operator: "NOT_EQUALS", value: 0, conditionOrder: 0 }
    ]
  };
  const result = evaluateRuleTree({ operator: "AND", items: [ruleItem(rule)] }, { election: {} });

  assert.equal(result.passed, false);
});

test("empty group fails closed", () => {
  const result = evaluateRuleTree({ operator: "AND", items: [] }, { election: {} });
  assert.equal(result.passed, false);
});

test("lockElectionRules stores both phases in a versioned snapshot", async () => {
  const openGroup = { id: "open-group", phase: "BEFORE_ELECTION_OPEN", operator: "AND", items: [] };
  const resultGroup = { id: "result-group", phase: "BEFORE_RESULT_PUBLICATION", operator: "AND", items: [] };
  const createdVersions = [];
  const updates = [];
  const db = {
    electionRuleSet: {
      findUnique: async () => ({
        id: "rule-set-1",
        version: 4,
        isLocked: false,
        openGroupId: "open-group",
        resultGroupId: "result-group"
      }),
      update: async args => updates.push(args)
    },
    ruleGroup: {
      findUnique: async ({ where }) => where.id === "open-group" ? openGroup : resultGroup
    },
    ruleVersion: {
      create: async args => createdVersions.push(args)
    },
    rule: { findMany: async () => [] }
  };

  const locked = await lockElectionRules(db, "election-1");

  assert.equal(locked, true);
  assert.equal(createdVersions.length, 1);
  assert.equal(createdVersions[0].data.version, 4);
  assert.deepEqual(createdVersions[0].data.snapshot, {
    BEFORE_ELECTION_OPEN: { group: openGroup, globalRules: [] },
    BEFORE_RESULT_PUBLICATION: { group: resultGroup, globalRules: [] }
  });
  assert.equal(updates.length, 1);
  assert.equal(updates[0].data.isLocked, true);
});

test("lockElectionRules is idempotent for an already locked rule set", async () => {
  let writes = 0;
  const db = {
    electionRuleSet: {
      findUnique: async () => ({ id: "rule-set-1", isLocked: true })
    },
    ruleVersion: { create: async () => { writes++; } },
    ruleGroup: { findUnique: async () => { writes++; } },
    rule: { findMany: async () => { writes++; return []; } }
  };

  const locked = await lockElectionRules(db, "election-1");
  assert.equal(locked, false);
  assert.equal(writes, 0);
});



test("live group trees exclude inactive, deleted, and global rules", async () => {
  const group = {
    id: "group-1",
    phase: "BEFORE_ELECTION_OPEN",
    operator: "OR",
    items: [
      ruleItem({ ...passingRule, scope: "GROUP_ONLY" }),
      ruleItem({ ...passingRule, id: "inactive", isActive: false, scope: "GROUP_ONLY" }, 1),
      ruleItem({ ...passingRule, id: "deleted", deletedAt: new Date(), scope: "GROUP_ONLY" }, 2),
      ruleItem({ ...passingRule, id: "global", scope: "GLOBAL" }, 3)
    ]
  };
  const tree = await loadRuleGroupTree({
    ruleGroup: { findUnique: async () => group }
  }, "group-1");
  assert.equal(tree.items.length, 1);
  assert.equal(tree.items[0].rule.id, "rule-1");
});

test("global rules are evaluated even when an election has no configured rule set", async () => {
  let logged = [];
  const db = {
    electionRuleSet: { findUnique: async () => null },
    rule: { findMany: async () => [{ ...passingRule, scope: "GLOBAL" }] },
    ruleExecution: { findMany: async () => [], createMany: async args => { logged = args.data; } }
  };
  const result = await evaluateElectionRules(db, "election-1", "BEFORE_ELECTION_OPEN", {
    election: { candidateCount: 2 }
  });
  assert.equal(result.passed, true);
  assert.equal(result.evaluations.length, 1);
  assert.equal(logged.length, 1);
  assert.equal(logged[0].ruleId, "rule-1");
  assert.equal(logged[0].ruleSetId, null);
});

test("global rule failure blocks election even without a rule group", async () => {
  const db = {
    electionRuleSet: { findUnique: async () => null },
    rule: { findMany: async () => [{ ...failingRule, scope: "GLOBAL" }] },
    ruleExecution: { findMany: async () => [], createMany: async () => undefined }
  };
  const result = await evaluateElectionRules(db, "election-1", "BEFORE_ELECTION_OPEN", {
    election: { candidateCount: 2 }
  });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations[0].ruleId, "rule-2");
});

test("locked election evaluation uses the immutable snapshot and records executions", async () => {
  const snapshotGroup = {
    id: "snapshot-group",
    operator: "AND",
    items: [ruleItem(passingRule)]
  };
  let logged;
  const db = {
    electionRuleSet: {
      findUnique: async () => ({
        id: "rule-set-1",
        isLocked: true,
        openGroupId: null,
        resultGroupId: null,
        versions: [{ snapshot: { BEFORE_ELECTION_OPEN: snapshotGroup } }]
      })
    },
    ruleExecution: {
      findMany: async () => [],
      createMany: async args => { logged = args.data; }
    }
  };

  const result = await evaluateElectionRules(db, "election-1", "BEFORE_ELECTION_OPEN", {
    election: { candidateCount: 2 }
  });

  assert.equal(result.passed, true);
  assert.equal(logged.length, 1);
  assert.equal(logged[0].phase, "BEFORE_ELECTION_OPEN");
  assert.equal(logged[0].ruleId, "rule-1");
});


test("NOT fails closed when its nested rule is missing required context", () => {
  const nested = {
    operator: "NOT",
    items: [{
      executionOrder: 0,
      rule: {
        ...passingRule,
        conditions: [{
          field: "election.candidateCount",
          operator: "GREATER_THAN",
          value: 2,
          conditionOrder: 0
        }]
      }
    }]
  };
  const result = evaluateRuleTree(nested, { election: {} });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 0);
});

test("NOT fails closed when its nested group is structurally invalid", () => {
  const nested = {
    operator: "NOT",
    items: [{
      executionOrder: 0,
      rule: null,
      childGroup: { operator: "AND", items: [] }
    }]
  };
  const result = evaluateRuleTree(nested, { election: { candidateCount: 5 } });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 0);
});

test("NOT still passes when a valid nested condition is false", () => {
  const nested = {
    operator: "NOT",
    items: [{
      executionOrder: 0,
      rule: {
        ...passingRule,
        conditions: [{
          field: "election.candidateCount",
          operator: "GREATER_THAN",
          value: 10,
          conditionOrder: 0
        }]
      }
    }]
  };
  const result = evaluateRuleTree(nested, { election: { candidateCount: 5 } });
  assert.equal(result.passed, true);
  assert.equal(result.evaluations.length, 1);
});

test("rule evaluation fails closed when a group tree exceeds maximum depth", () => {
  let nested: any = { operator: "AND", items: [ruleItem(passingRule)] };
  for (let depth = 1; depth < 9; depth++) {
    nested = { operator: "AND", items: [{ executionOrder: 0, rule: null, childGroup: nested }] };
  }
  const result = evaluateRuleTree(nested, { election: { candidateCount: 2 } });
  assert.equal(result.passed, false);
});

test("rule evaluation fails closed when a group contains more than the maximum number of items", () => {
  const oversized = {
    operator: "AND",
    items: Array.from({ length: 51 }, (_, executionOrder) => ruleItem(passingRule, executionOrder))
  };
  const result = evaluateRuleTree(oversized, { election: { candidateCount: 2 } });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 0);
});

test("loading a persisted rule tree rejects nesting deeper than the configured limit", async () => {
  const groups = new Map<string, any>();
  for (let depth = 1; depth <= 9; depth++) {
    groups.set(`group-${depth}`, {
      id: `group-${depth}`,
      phase: "BEFORE_ELECTION_OPEN",
      operator: "AND",
      items: depth < 9
        ? [{ executionOrder: 0, rule: null, childGroupId: `group-${depth + 1}` }]
        : [ruleItem(passingRule)]
    });
  }
  await assert.rejects(
    () => loadRuleGroupTree({
      ruleGroup: { findUnique: async ({ where }: any) => groups.get(where.id) || null }
    }, "group-1"),
    /độ sâu tối đa 8 cấp/
  );
});

test("loading a persisted rule group rejects more than 50 direct items", async () => {
  const oversizedGroup = {
    id: "oversized-group",
    phase: "BEFORE_ELECTION_OPEN",
    operator: "AND",
    items: Array.from({ length: 51 }, (_, executionOrder) => ruleItem(passingRule, executionOrder))
  };
  await assert.rejects(
    () => loadRuleGroupTree({
      ruleGroup: { findUnique: async () => oversizedGroup }
    }, "oversized-group"),
    /tối đa 50 mục/
  );
});


test("rule evaluation fails closed when a snapshot contains a malformed items value", () => {
  const result = evaluateRuleTree({ operator: "AND", items: null }, { election: { candidateCount: 2 } });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 0);
});

test("loading a persisted rule tree rejects more than 200 groups", async () => {
  const groups = new Map<string, any>();
  groups.set("root", {
    id: "root",
    phase: "BEFORE_ELECTION_OPEN",
    operator: "AND",
    items: Array.from({ length: 50 }, (_, index) => ({
      executionOrder: index,
      rule: null,
      childGroupId: `branch-${index}`
    }))
  });
  for (let branch = 0; branch < 50; branch++) {
    groups.set(`branch-${branch}`, {
      id: `branch-${branch}`,
      phase: "BEFORE_ELECTION_OPEN",
      operator: "AND",
      items: Array.from({ length: 5 }, (_, index) => ({
        executionOrder: index,
        rule: null,
        childGroupId: `leaf-${branch}-${index}`
      }))
    });
    for (let leaf = 0; leaf < 5; leaf++) {
      const id = `leaf-${branch}-${leaf}`;
      groups.set(id, { id, phase: "BEFORE_ELECTION_OPEN", operator: "AND", items: [] });
    }
  }
  await assert.rejects(
    () => loadRuleGroupTree({
      ruleGroup: { findUnique: async ({ where }: any) => groups.get(where.id) || null }
    }, "root"),
    /vượt quá 200 nhóm/
  );
});


test("saving a rule group rejects a resulting tree deeper than eight levels", async () => {
  const groups = new Map<string, any>();
  for (let depth = 1; depth <= 8; depth++) {
    groups.set(`child-${depth}`, {
      items: depth < 8 ? [{ childGroupId: `child-${depth + 1}` }] : []
    });
  }
  const error = await validateRuleGroupStructure(
    { ruleGroup: { findUnique: async ({ where }: any) => groups.get(where.id) || null } },
    "root",
    [{ childGroupId: "child-1" }]
  );
  assert.match(error || "", /độ sâu tối đa 8 cấp/);
});

test("saving a rule group rejects a resulting tree with more than 200 groups", async () => {
  const groups = new Map<string, any>();
  const rootItems = Array.from({ length: 50 }, (_, index) => ({ childGroupId: `branch-${index}` }));
  for (let branch = 0; branch < 50; branch++) {
    groups.set(`branch-${branch}`, {
      items: Array.from({ length: 3 }, (_, index) => ({ childGroupId: `leaf-${branch}-${index}` }))
    });
    for (let leaf = 0; leaf < 3; leaf++) groups.set(`leaf-${branch}-${leaf}`, { items: [] });
  }
  const error = await validateRuleGroupStructure(
    { ruleGroup: { findUnique: async ({ where }: any) => groups.get(where.id) || null } },
    "root",
    rootItems
  );
  assert.match(error || "", /vượt quá 200 nhóm/);
});

test("saving a rule group rejects a cycle in existing descendant links", async () => {
  const groups = new Map<string, any>([
    ["child", { items: [{ childGroupId: "root" }] }]
  ]);
  const error = await validateRuleGroupStructure(
    { ruleGroup: { findUnique: async ({ where }: any) => groups.get(where.id) || null } },
    "root",
    [{ childGroupId: "child" }]
  );
  assert.match(error || "", /vòng lặp/);
});


test("loading a persisted rule tree rejects an item linked to both a rule and a child group", async () => {
  const malformed = {
    id: "malformed-group",
    phase: "BEFORE_ELECTION_OPEN",
    operator: "AND",
    items: [{
      executionOrder: 0,
      ruleId: passingRule.id,
      childGroupId: "child",
      rule: { ...passingRule, scope: "GROUP_ONLY" }
    }]
  };
  await assert.rejects(
    () => loadRuleGroupTree({
      ruleGroup: { findUnique: async () => malformed }
    }, "malformed-group"),
    /chính xác một luật hoặc một nhóm con/
  );
});

test("loading a persisted rule tree rejects a rule from another phase", async () => {
  const mismatched = {
    id: "phase-group",
    phase: "BEFORE_ELECTION_OPEN",
    operator: "AND",
    items: [{
      ...ruleItem({ ...passingRule, phase: "BEFORE_RESULT_PUBLICATION" }),
      ruleId: passingRule.id
    }]
  };
  await assert.rejects(
    () => loadRuleGroupTree({
      ruleGroup: { findUnique: async () => mismatched }
    }, "phase-group"),
    /khác giai đoạn/
  );
});

test("loading a persisted NOT group rejects multiple operands", async () => {
  const malformed = {
    id: "not-group",
    phase: "BEFORE_ELECTION_OPEN",
    operator: "NOT",
    items: [ruleItem(passingRule), ruleItem(failingRule, 1)]
  };
  await assert.rejects(
    () => loadRuleGroupTree({
      ruleGroup: { findUnique: async () => malformed }
    }, "not-group"),
    /NOT phải chứa đúng một mục/
  );
});


test("rule evaluation rejects an operand linked to both a rule and a child group", () => {
  const malformed = {
    operator: "AND",
    items: [{
      executionOrder: 0,
      rule: passingRule,
      childGroup: { operator: "AND", items: [ruleItem(passingRule)] }
    }]
  };
  const result = evaluateRuleTree(malformed, { election: { candidateCount: 5 } });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 0);
});

test("NOT rejects an operand linked to both a rule and a child group", () => {
  const malformed = {
    operator: "NOT",
    items: [{
      executionOrder: 0,
      rule: failingRule,
      childGroup: { operator: "AND", items: [ruleItem(passingRule)] }
    }]
  };
  const result = evaluateRuleTree(malformed, { election: { candidateCount: 2 } });
  assert.equal(result.passed, false);
  assert.equal(result.evaluations.length, 0);
});


test("numeric IN condition rejects non-finite values in persisted rule snapshots", () => {
  const rule = {
    ...passingRule,
    conditions: [{
      field: "election.candidateCount",
      operator: "IN",
      value: [Number.POSITIVE_INFINITY],
      conditionOrder: 0
    }]
  };
  const result = evaluateRuleTree({ operator: "AND", items: [ruleItem(rule)] }, {
    election: { candidateCount: Number.POSITIVE_INFINITY }
  });
  assert.equal(result.passed, false);
});

test("numeric EQUALS condition rejects string values in malformed snapshots", () => {
  const rule = {
    ...passingRule,
    conditions: [{
      field: "election.candidateCount",
      operator: "EQUALS",
      value: "5",
      conditionOrder: 0
    }]
  };
  const result = evaluateRuleTree({ operator: "AND", items: [ruleItem(rule)] }, {
    election: { candidateCount: "5" }
  });
  assert.equal(result.passed, false);
});
