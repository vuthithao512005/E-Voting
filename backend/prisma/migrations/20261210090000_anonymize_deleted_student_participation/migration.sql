-- Preserve turnout history while anonymizing a deleted student's identity.
ALTER TABLE "VoteParticipation" DROP CONSTRAINT "VoteParticipation_studentId_fkey";
ALTER TABLE "VoteParticipation" ALTER COLUMN "studentId" DROP NOT NULL;
ALTER TABLE "VoteParticipation"
ADD CONSTRAINT "VoteParticipation_studentId_fkey"
FOREIGN KEY ("studentId") REFERENCES "Student"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
