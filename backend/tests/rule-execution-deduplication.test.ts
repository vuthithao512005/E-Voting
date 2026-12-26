import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateElectionRules } from "../src/modules/rules/rule-engine.js";

test("repeated evaluation with the same context records each rule only once", async () => {
  const executions: Array<{
    electionId: string;
    ruleSetId: string | null;
    ruleId: string;
    phase: string;
    passed: boolean;
    message: string;
    context: Record<string, unknown>;
  }> = [];

  const db = {
    electionRuleSet: { findUnique: async () => null },
    rule: {
      findMany: async () => [{
        id: "rule-1",
        code: "R_MIN_CANDIDATES",
        name: "Số ứng viên tối thiểu",
        isActive: true,
        failureMessage: "Chưa đủ ứng viên.",
        conditions: [{
          field: "election.candidateCount",
          operator: "GREATER_THAN_OR_EQUAL",
          value: 5,
          conditionOrder: 0
        }]
      }]
    },
    ruleExecution: {
      findMany: async ({ where }: { where: { electionId: string; phase: string; context: { equals: Record<string, unknown> } } }) =>
        executions.filter(item =>
          item.electionId === where.electionId &&
          item.phase === where.phase &&
          JSON.stringify(item.context) === JSON.stringify(where.context.equals)
        ),
      createMany: async ({ data }: { data: typeof executions }) => {
        executions.push(...data);
        return { count: data.length };
      }
    }
  };

  const context = { election: { candidateCount: 2, eligibleVoterCount: 10, durationHours: 2 } };
  const first = await evaluateElectionRules(db, "election-1", "BEFORE_ELECTION_OPEN", context);
  const repeated = await evaluateElectionRules(db, "election-1", "BEFORE_ELECTION_OPEN", context);

  assert.equal(first.passed, false);
  assert.equal(repeated.passed, false);
  assert.equal(executions.length, 1, "identical retries must not duplicate execution history");

  await evaluateElectionRules(db, "election-1", "BEFORE_ELECTION_OPEN", {
    election: { candidateCount: 6, eligibleVoterCount: 10, durationHours: 2 }
  });
  assert.equal(executions.length, 2, "a materially different context must create a new history entry");
});
