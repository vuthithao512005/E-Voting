-- Add composite candidate key so a ballot cannot reference a candidate
-- belonging to a different election.
CREATE UNIQUE INDEX "Candidate_electionId_id_key" ON "Candidate"("electionId", "id");

-- Record that a student has participated without storing their choice here.
CREATE TABLE "VoteParticipation" (
    "id" UUID NOT NULL,
    "electionId" UUID NOT NULL,
    "studentId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VoteParticipation_pkey" PRIMARY KEY ("id")
);

-- Anonymous ballot: deliberately has no studentId.
CREATE TABLE "Ballot" (
    "id" UUID NOT NULL,
    "electionId" UUID NOT NULL,
    "candidateId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Ballot_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VoteParticipation_electionId_studentId_key"
ON "VoteParticipation"("electionId", "studentId");

CREATE INDEX "VoteParticipation_studentId_idx"
ON "VoteParticipation"("studentId");

CREATE INDEX "Ballot_electionId_candidateId_idx"
ON "Ballot"("electionId", "candidateId");

ALTER TABLE "VoteParticipation"
ADD CONSTRAINT "VoteParticipation_electionId_fkey"
FOREIGN KEY ("electionId") REFERENCES "Election"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "VoteParticipation"
ADD CONSTRAINT "VoteParticipation_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "Student"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Ballot"
ADD CONSTRAINT "Ballot_electionId_fkey"
FOREIGN KEY ("electionId") REFERENCES "Election"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Ballot"
ADD CONSTRAINT "Ballot_electionId_candidateId_fkey"
FOREIGN KEY ("electionId", "candidateId")
REFERENCES "Candidate"("electionId", "id")
ON DELETE RESTRICT ON UPDATE CASCADE;
