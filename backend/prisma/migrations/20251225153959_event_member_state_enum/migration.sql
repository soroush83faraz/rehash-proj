-- CreateEnum
CREATE TYPE "EventMemberRole" AS ENUM ('HOST', 'PARTICIPANT');

-- CreateEnum
CREATE TYPE "EventMemberState" AS ENUM ('ACTIVE', 'LEFT', 'REMOVED');

-- AlterTable
ALTER TABLE "EventMember" ADD COLUMN     "leftAt" TIMESTAMP(3),
ADD COLUMN     "removedAt" TIMESTAMP(3),
ADD COLUMN     "state" "EventMemberState" NOT NULL DEFAULT 'ACTIVE';
