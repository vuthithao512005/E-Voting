ALTER TABLE "Election"
  ADD COLUMN "statusChangeSource" VARCHAR(20),
  ADD COLUMN "statusChangedAt" TIMESTAMP(3);
