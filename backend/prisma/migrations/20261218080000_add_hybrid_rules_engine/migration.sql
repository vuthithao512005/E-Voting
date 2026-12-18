-- Hybrid Rules Engine: fixed rules remain in backend code; configurable rules are stored here.
CREATE TYPE "RulePhase" AS ENUM ('BEFORE_ELECTION_OPEN', 'BEFORE_RESULT_PUBLICATION');
CREATE TYPE "RuleOperator" AS ENUM ('EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'GREATER_THAN_OR_EQUAL', 'LESS_THAN', 'LESS_THAN_OR_EQUAL', 'IN', 'NOT_IN');
CREATE TYPE "RuleGroupOperator" AS ENUM ('AND', 'OR', 'NOT', 'SEQUENCE');

CREATE TABLE "Rule" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "phase" "RulePhase" NOT NULL,
  "failureMessage" TEXT NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Rule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RuleCondition" (
  "id" UUID NOT NULL,
  "ruleId" UUID NOT NULL,
  "field" TEXT NOT NULL,
  "operator" "RuleOperator" NOT NULL,
  "value" JSONB NOT NULL,
  "conditionOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "RuleCondition_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RuleGroup" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "phase" "RulePhase" NOT NULL,
  "operator" "RuleGroupOperator" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RuleGroup_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RuleGroupItem" (
  "id" UUID NOT NULL,
  "groupId" UUID NOT NULL,
  "ruleId" UUID,
  "childGroupId" UUID,
  "executionOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "RuleGroupItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "RuleGroupItem_exactly_one_target_check"
    CHECK (("ruleId" IS NOT NULL AND "childGroupId" IS NULL) OR ("ruleId" IS NULL AND "childGroupId" IS NOT NULL))
);

CREATE TABLE "ElectionRuleSet" (
  "id" UUID NOT NULL,
  "electionId" UUID NOT NULL,
  "openGroupId" UUID,
  "resultGroupId" UUID,
  "isLocked" BOOLEAN NOT NULL DEFAULT false,
  "lockedAt" TIMESTAMP(3),
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ElectionRuleSet_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RuleVersion" (
  "id" UUID NOT NULL,
  "ruleSetId" UUID NOT NULL,
  "version" INTEGER NOT NULL,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RuleVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RuleExecution" (
  "id" UUID NOT NULL,
  "electionId" UUID NOT NULL,
  "ruleSetId" UUID,
  "ruleId" UUID,
  "phase" "RulePhase" NOT NULL,
  "passed" BOOLEAN NOT NULL,
  "message" TEXT NOT NULL,
  "context" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RuleExecution_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Rule_code_key" ON "Rule"("code");
CREATE INDEX "Rule_phase_isActive_idx" ON "Rule"("phase", "isActive");
CREATE INDEX "RuleCondition_ruleId_conditionOrder_idx" ON "RuleCondition"("ruleId", "conditionOrder");
CREATE INDEX "RuleGroup_phase_idx" ON "RuleGroup"("phase");
CREATE UNIQUE INDEX "RuleGroupItem_groupId_executionOrder_key" ON "RuleGroupItem"("groupId", "executionOrder");
CREATE INDEX "RuleGroupItem_ruleId_idx" ON "RuleGroupItem"("ruleId");
CREATE INDEX "RuleGroupItem_childGroupId_idx" ON "RuleGroupItem"("childGroupId");
CREATE UNIQUE INDEX "ElectionRuleSet_electionId_key" ON "ElectionRuleSet"("electionId");
CREATE UNIQUE INDEX "RuleVersion_ruleSetId_version_key" ON "RuleVersion"("ruleSetId", "version");
CREATE INDEX "RuleExecution_electionId_createdAt_idx" ON "RuleExecution"("electionId", "createdAt");
CREATE INDEX "RuleExecution_ruleSetId_phase_idx" ON "RuleExecution"("ruleSetId", "phase");
CREATE INDEX "RuleExecution_ruleId_idx" ON "RuleExecution"("ruleId");

ALTER TABLE "RuleCondition" ADD CONSTRAINT "RuleCondition_ruleId_fkey"
  FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RuleGroupItem" ADD CONSTRAINT "RuleGroupItem_groupId_fkey"
  FOREIGN KEY ("groupId") REFERENCES "RuleGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RuleGroupItem" ADD CONSTRAINT "RuleGroupItem_ruleId_fkey"
  FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "RuleGroupItem" ADD CONSTRAINT "RuleGroupItem_childGroupId_fkey"
  FOREIGN KEY ("childGroupId") REFERENCES "RuleGroup"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ElectionRuleSet" ADD CONSTRAINT "ElectionRuleSet_electionId_fkey"
  FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ElectionRuleSet" ADD CONSTRAINT "ElectionRuleSet_openGroupId_fkey"
  FOREIGN KEY ("openGroupId") REFERENCES "RuleGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ElectionRuleSet" ADD CONSTRAINT "ElectionRuleSet_resultGroupId_fkey"
  FOREIGN KEY ("resultGroupId") REFERENCES "RuleGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RuleVersion" ADD CONSTRAINT "RuleVersion_ruleSetId_fkey"
  FOREIGN KEY ("ruleSetId") REFERENCES "ElectionRuleSet"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RuleExecution" ADD CONSTRAINT "RuleExecution_electionId_fkey"
  FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RuleExecution" ADD CONSTRAINT "RuleExecution_ruleSetId_fkey"
  FOREIGN KEY ("ruleSetId") REFERENCES "ElectionRuleSet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "RuleExecution" ADD CONSTRAINT "RuleExecution_ruleId_fkey"
  FOREIGN KEY ("ruleId") REFERENCES "Rule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
