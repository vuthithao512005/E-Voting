CREATE TYPE "AuditAnchorStatus" AS ENUM ('PENDING', 'CONFIRMED', 'FAILED');

CREATE TABLE "ElectionAuditAnchor" (
  "id" UUID NOT NULL,
  "electionId" UUID NOT NULL,
  "electionRef" VARCHAR(66) NOT NULL,
  "commitment" VARCHAR(66) NOT NULL,
  "snapshotVersion" INTEGER NOT NULL DEFAULT 1,
  "chainId" BIGINT NOT NULL,
  "contractAddress" VARCHAR(42) NOT NULL,
  "contractCodeHash" VARCHAR(66) NOT NULL,
  "transactionHash" VARCHAR(66),
  "blockNumber" BIGINT,
  "status" "AuditAnchorStatus" NOT NULL DEFAULT 'PENDING',
  "encryptedVerificationData" TEXT NOT NULL,
  "errorMessage" TEXT,
  "confirmedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ElectionAuditAnchor_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ElectionAuditAnchor_electionId_key" ON "ElectionAuditAnchor"("electionId");
CREATE UNIQUE INDEX "ElectionAuditAnchor_electionRef_key" ON "ElectionAuditAnchor"("electionRef");
CREATE INDEX "ElectionAuditAnchor_status_updatedAt_idx" ON "ElectionAuditAnchor"("status", "updatedAt");

ALTER TABLE "ElectionAuditAnchor"
  ADD CONSTRAINT "ElectionAuditAnchor_electionId_fkey"
  FOREIGN KEY ("electionId") REFERENCES "Election"("id") ON DELETE CASCADE ON UPDATE CASCADE;
