ALTER TABLE "Rule" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Rule_deletedAt_idx" ON "Rule"("deletedAt");
