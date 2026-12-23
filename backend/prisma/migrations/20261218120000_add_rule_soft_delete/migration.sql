ALTER TABLE "Rule" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Rule_deletedAt_idx" ON "Rule"("deletedAt");

CREATE TYPE "RuleScope" AS ENUM ('GLOBAL', 'GROUP_ONLY');
ALTER TABLE "Rule" ADD COLUMN "scope" "RuleScope" NOT NULL DEFAULT 'GROUP_ONLY';
