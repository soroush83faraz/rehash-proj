/*
  Warnings:

  - The `role` column on the `EventMember` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "EventMember" DROP COLUMN "role",
ADD COLUMN     "role" "EventMemberRole" NOT NULL DEFAULT 'PARTICIPANT';
