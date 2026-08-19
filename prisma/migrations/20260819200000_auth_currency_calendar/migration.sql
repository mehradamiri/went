-- Adds accounts, per-user display settings, and pack ownership.
--
-- Written by hand rather than generated: the class-session table is being
-- renamed `Session` -> `Attendance` to free the name for auth sessions, and
-- the generated diff would instead have dropped `packId` off the existing
-- table and recreated the rows empty, destroying every logged attendance.

-- 1. Accounts.
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "passwordHash" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "calendar" TEXT NOT NULL DEFAULT 'gregorian',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- 2. Rename the class-session table, keeping its rows, keys and indexes.
ALTER TABLE "Session" RENAME TO "Attendance";
ALTER TABLE "Attendance" RENAME CONSTRAINT "Session_pkey" TO "Attendance_pkey";
ALTER TABLE "Attendance" RENAME CONSTRAINT "Session_packId_fkey" TO "Attendance_packId_fkey";
ALTER INDEX "Session_date_idx" RENAME TO "Attendance_date_idx";
ALTER INDEX "Session_packId_date_key" RENAME TO "Attendance_packId_date_key";

-- 3. Auth sessions. Only the token hash is stored.
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. Pack ownership. Added nullable, backfilled, then locked to NOT NULL so
--    packs that predate accounts survive instead of being deleted.
ALTER TABLE "Pack" ADD COLUMN "userId" TEXT;

-- The placeholder hash contains no ':' separator, so `verifyPassword` rejects
-- every password against it. Seeding sets a real one; until then the account
-- exists only to own these rows and cannot be signed into.
INSERT INTO "User" ("id", "email", "name", "passwordHash", "updatedAt")
SELECT 'usr_legacy_owner', 'demo@example.com', 'Demo', 'unusable', CURRENT_TIMESTAMP
WHERE EXISTS (SELECT 1 FROM "Pack");

UPDATE "Pack" SET "userId" = 'usr_legacy_owner' WHERE "userId" IS NULL;
ALTER TABLE "Pack" ALTER COLUMN "userId" SET NOT NULL;

ALTER TABLE "Pack" ADD CONSTRAINT "Pack_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

DROP INDEX "Pack_archived_createdAt_idx";
CREATE INDEX "Pack_userId_archived_createdAt_idx" ON "Pack"("userId", "archived", "createdAt");
