import assert from "node:assert/strict";
import test from "node:test";
import {
  evaluateElectionRules,
  evaluateRuleTree,
  lockElectionRules,
  loadRuleGroupTree
} from "../src/modules/rules/rule-engine.js";

const passingRule = {
  id: "rule-1",
  code: "RULE001",
  name: "Toi thieu ung vien",
  isActive: true,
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
    ruleExecution: { createMany: async args => { logged = args.data; } }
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
    ruleExecution: { createMany: async () => undefined }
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
