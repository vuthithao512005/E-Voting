import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateRuleTree } from "../src/modules/rules/rule-engine.js";

function ruleItem(
  id: string,
  field: string,
  operator: string,
  value: unknown,
  executionOrder = 0,
  conditionOrder = 0
) {
  return {
    executionOrder,
    rule: {
      id,
      code: id.toUpperCase(),
      name: `Rule ${id}`,
      isActive: true,
      failureMessage: `Rule ${id} failed.`,
      conditions: [{ field, operator, value, conditionOrder }]
    },
    childGroup: null
  };
}

function group(operator: string, items: any[]) {
  return { operator, items };
}

const context = {
  election: {
    candidateCount: 3,
    eligibleVoterCount: 100,
    turnoutPercentage: 75
  }
};

test("AND passes only when every rule passes", () => {
  const result = evaluateRuleTree(group("AND", [
    ruleItem("r1", "election.candidateCount", "GREATER_THAN", 1),
    ruleItem("r2", "election.eligibleVoterCount", "GREATER_THAN_OR_EQUAL", 100, 1)
  ]), context);

  assert.equal(result.passed, true);
  assert.equal(result.evaluations.length, 2);
});

test("AND fails when at least one rule fails", () => {
  const result = evaluateRuleTree(group("AND", [
    ruleItem("r1", "election.candidateCount", "GREATER_THAN", 1),
    ruleItem("r2", "election.eligibleVoterCount", "LESS_THAN", 50, 1)
  ]), context);

  assert.equal(result.passed, false);
  assert.equal(result.evaluations.some(item => !item.passed), true);
});

test("OR passes when one child rule passes", () => {
  const result = evaluateRuleTree(group("OR", [
    ruleItem("r1", "election.candidateCount", "LESS_THAN", 1),
    ruleItem("r2", "election.eligibleVoterCount", "EQUALS", 100, 1)
  ]), context);

  assert.equal(result.passed, true);
});

test("NOT negates exactly one child result", () => {
  const result = evaluateRuleTree(group("NOT", [
    ruleItem("r1", "election.candidateCount", "LESS_THAN", 1)
  ]), context);

  assert.equal(result.passed, true);
  assert.equal(result.evaluations[0].passed, false);
});

test("NOT with more than one item fails closed", () => {
  const result = evaluateRuleTree(group("NOT", [
    ruleItem("r1", "election.candidateCount", "GREATER_THAN", 1),
    ruleItem("r2", "election.eligibleVoterCount", "EQUALS", 100, 1)
  ]), context);

  assert.equal(result.passed, false);
});

test("SEQUENCE evaluates in execution order and stops at the first failure", () => {
  const result = evaluateRuleTree(group("SEQUENCE", [
    ruleItem("second", "election.candidateCount", "GREATER_THAN", 10, 1),
    ruleItem("first", "election.candidateCount", "EQUALS", 3, 0),
    ruleItem("third", "election.eligibleVoterCount", "EQUALS", 100, 2)
  ]), context);

  assert.equal(result.passed, false);
  assert.deepEqual(result.evaluations.map(item => item.ruleId), ["first", "second"]);
});

test("missing context fails closed for NOT_EQUALS", () => {
  const result = evaluateRuleTree(group("AND", [
    ruleItem("r1", "election.missingValue", "NOT_EQUALS", 0)
  ]), { election: {} });

  assert.equal(result.passed, false);
});

test("missing context fails closed for NOT_IN", () => {
  const result = evaluateRuleTree(group("AND", [
    ruleItem("r1", "election.missingValue", "NOT_IN", [1, 2])
  ]), { election: {} });

  assert.equal(result.passed, false);
});

test("empty groups fail closed", () => {
  const result = evaluateRuleTree(group("AND", []), context);

  assert.equal(result.passed, false);
  assert.deepEqual(result.evaluations, []);
});

test("nested groups are evaluated recursively and inactive rules are ignored", () => {
  const inactive = ruleItem("inactive", "election.candidateCount", "GREATER_THAN", 999);
  inactive.rule.isActive = false;

  const result = evaluateRuleTree(group("AND", [
    { executionOrder: 0, rule: null, childGroup: group("OR", [
      ruleItem("r1", "election.candidateCount", "EQUALS", 3),
      ruleItem("r2", "election.turnoutPercentage", "LESS_THAN", 10, 1)
    ]) },
    { ...inactive, executionOrder: 1 }
  ]), context);

  assert.equal(result.passed, true);
  assert.deepEqual(result.evaluations.map(item => item.ruleId), ["r1"]);
});
