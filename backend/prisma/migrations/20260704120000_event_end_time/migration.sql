-- AlterTable: add optional endTime to Event
ALTER TABLE "Event" ADD COLUMN "endTime" TIMESTAMP(3);

-- Backfill legacy rows so an event always has a computable end (default 3h after start)
UPDATE "Event" SET "endTime" = "startTime" + interval '3 hours' WHERE "endTime" IS NULL;
