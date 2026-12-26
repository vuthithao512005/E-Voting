-- Cho phep mot cuoc bau cu co nhieu lan neo kiem toan tren cac chain/contract khac nhau.
-- Khong xoa hoac sua cac ban ghi audit hien co.
DROP INDEX IF EXISTS "ElectionAuditAnchor_electionId_key";
CREATE INDEX "ElectionAuditAnchor_electionId_createdAt_idx"
  ON "ElectionAuditAnchor"("electionId", "createdAt" DESC);
