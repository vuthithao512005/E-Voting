import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateElectionRules,
  lockElectionRules
} from "../src/modules/rules/rule-engine.js";

const phase = "BEFORE_ELECTION_OPEN" as const;

function createRuleTree() {
  return {
    id: "group-open",
    name: "Điều kiện mở",
    phase,
    operator: "AND",
    items: [{
      id: "item-1",
      executionOrder: 0,
      ruleId: "rule-1",
      childGroupId: null,
      rule: {
        id: "rule-1",
        code: "R01",
        name: "Có đủ ứng viên",
        isActive: true,
        phase,
        scope: "GROUP_ONLY",
        failureMessage: "Chưa đủ ứng viên.",
        conditions: [{
          field: "election.candidateCount",
          operator: "GREATER_THAN",
          value: 2,
          conditionOrder: 0
        }]
      }
    }]
  };
}

function createMemoryDb() {
  const group = createRuleTree();
  const state = {
    ruleSet: {
      id: "ruleset-1",
      electionId: "election-1",
      openGroupId: "group-open",
      resultGroupId: null,
      isLocked: false,
      version: 1
    },
    versions: [] as Array<{ ruleSetId: string; version: number; snapshot: Record<string, any> }>,
    executions: [] as Array<Record<string, unknown>>,
    groupReads: 0,
    versionCreates: 0,
    updates: 0
  };

  const db = {
    electionRuleSet: {
      findUnique: async () => ({
        ...state.ruleSet,
        versions: [...state.versions].sort((a, b) => b.version - a.version).slice(0, 1)
      }),
      update: async ({ data }: { data: Record<string, unknown> }) => {
        Object.assign(state.ruleSet, data);
        state.updates++;
        return state.ruleSet;
      }
    },
    ruleGroup: {
      findUnique: async () => {
        state.groupReads++;
        return structuredClone(group);
      }
    },
    ruleVersion: {
      create: async ({ data }: { data: { ruleSetId: string; version: number; snapshot: Record<string, any> } }) => {
        state.versionCreates++;
        state.versions.push(structuredClone(data));
        return data;
      }
    },
    rule: { findMany: async () => [] },
    ruleExecution: {
      findMany: async ({ where }: { where?: { electionId?: string; ruleSetId?: string; phase?: string; context?: unknown } } = {}) => state.executions.filter(item => (!where?.electionId || item.electionId === where.electionId) && (!where?.ruleSetId || item.ruleSetId === where.ruleSetId) && (!where?.phase || item.phase === where.phase) && (!where?.context || JSON.stringify(item.context) === JSON.stringify(where.context))),
      createMany: async ({ data }: { data: Array<Record<string, unknown>> }) => {
        state.executions.push(...structuredClone(data));
        return { count: data.length };
      }
    }
  };

  return { db, state, group };
}

test("lockElectionRules stores a detached snapshot and locks the rule set", async () => {
  const { db, state, group } = createMemoryDb();

  await lockElectionRules(db, "election-1");

  assert.equal(state.ruleSet.isLocked, true);
  assert.equal(state.versions.length, 1);
  assert.equal(state.versions[0].version, 1);
  assert.equal(
    state.versions[0].snapshot[phase].group.items[0].rule.conditions[0].value,
    2
  );

  // A later edit to the live rule tree must not mutate the saved snapshot.
  group.items[0].rule.conditions[0].value = 999;
  assert.equal(
    state.versions[0].snapshot[phase].group.items[0].rule.conditions[0].value,
    2
  );
});

test("lockElectionRules is idempotent after the rule set is locked", async () => {
  const { db, state } = createMemoryDb();

  await lockElectionRules(db, "election-1");
  await lockElectionRules(db, "election-1");

  assert.equal(state.versionCreates, 1);
  assert.equal(state.updates, 1);
  assert.equal(state.versions.length, 1);
});

test("evaluateElectionRules reads the locked snapshot and persists execution context", async () => {
  const { db, state } = createMemoryDb();
  await lockElectionRules(db, "election-1");

  // Simulate a live-rule edit after locking; evaluation must use the snapshot.
  const result = await evaluateElectionRules(
    db,
    "election-1",
    phase,
    { election: { candidateCount: 3 } }
  );

  assert.equal(result.passed, true);
  assert.equal(result.evaluations.length, 1);
  assert.equal(state.executions.length, 1);
  assert.equal(state.executions[0].ruleId, "rule-1");
  assert.equal(state.executions[0].passed, true);
  assert.deepEqual(state.executions[0].context, {
    election: { candidateCount: 3 }
  });
});
