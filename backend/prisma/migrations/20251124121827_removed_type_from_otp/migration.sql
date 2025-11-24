/*
  Warnings:

  - You are about to drop the column `type` on the `OtpCode` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "OtpCode" DROP COLUMN "type";

-- DropEnum
DROP TYPE "OtpType";
