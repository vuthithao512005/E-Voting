CREATE TYPE "ElectionResultDecision" AS ENUM ('PENDING', 'RECOGNIZED', 'REJECTED');

ALTER TABLE "Election"
ADD COLUMN "resultDecision" "ElectionResultDecision" NOT NULL DEFAULT 'PENDING',
ADD COLUMN "resultDecisionAt" TIMESTAMP(3),
ADD COLUMN "resultDecidedById" UUID;
