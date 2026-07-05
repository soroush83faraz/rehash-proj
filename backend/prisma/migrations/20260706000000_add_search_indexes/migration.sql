-- Add indexes to support event geospatial search and moderation-report export.
-- Safe/additive; IF NOT EXISTS makes re-runs idempotent.
--
-- NOTE (production): CREATE INDEX takes a brief write lock. On a large table run
-- the GiST index manually with CONCURRENTLY (cannot run inside a transaction):
--   CREATE INDEX CONCURRENTLY "Event_location_gist_idx" ON "Event" USING GIST ("location");

-- GiST spatial index for PostGIS proximity search (ST_DWithin / ST_Distance).
-- `Event.location` is an Unsupported() column, so it cannot be declared via
-- Prisma @@index and is created here in raw SQL.
CREATE INDEX IF NOT EXISTS "Event_location_gist_idx" ON "Event" USING GIST ("location");

-- Speed up moderation-report export filtering (status + createdAt range).
CREATE INDEX IF NOT EXISTS "MessageReport_status_createdAt_idx" ON "MessageReport" ("status", "createdAt");
