/*
  Warnings:

  - A unique constraint covering the columns `[googleId]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "MemoryMood" AS ENUM ('HAPPY', 'SAD', 'LOVE', 'FUNNY', 'GRATEFUL', 'MOTIVATED', 'PERSONAL');

-- AlterTable
ALTER TABLE "FamilyEvent" ADD COLUMN     "imageUrl" TEXT,
ALTER COLUMN "familyId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "address" TEXT,
ADD COLUMN     "bloodGroup" TEXT,
ADD COLUMN     "fatherName" TEXT,
ADD COLUMN     "languages" TEXT,
ADD COLUMN     "maritalStatus" TEXT,
ADD COLUMN     "motherName" TEXT,
ADD COLUMN     "motherTongue" TEXT,
ADD COLUMN     "nativePlace" TEXT,
ADD COLUMN     "postalCode" TEXT,
ADD COLUMN     "spouseName" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "googleId" TEXT,
ALTER COLUMN "password" DROP NOT NULL;

-- CreateTable
CREATE TABLE "TemporaryMemory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "mood" "MemoryMood" NOT NULL DEFAULT 'PERSONAL',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TemporaryMemory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyEventRecipient" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sharedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamilyEventRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyEventLike" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamilyEventLike_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TemporaryMemory_userId_expiresAt_idx" ON "TemporaryMemory"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "FamilyEventRecipient_userId_idx" ON "FamilyEventRecipient"("userId");

-- CreateIndex
CREATE INDEX "FamilyEventRecipient_sharedById_idx" ON "FamilyEventRecipient"("sharedById");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyEventRecipient_eventId_userId_key" ON "FamilyEventRecipient"("eventId", "userId");

-- CreateIndex
CREATE INDEX "FamilyEventLike_userId_idx" ON "FamilyEventLike"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyEventLike_eventId_userId_key" ON "FamilyEventLike"("eventId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");

-- AddForeignKey
ALTER TABLE "TemporaryMemory" ADD CONSTRAINT "TemporaryMemory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyEventRecipient" ADD CONSTRAINT "FamilyEventRecipient_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "FamilyEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyEventRecipient" ADD CONSTRAINT "FamilyEventRecipient_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyEventRecipient" ADD CONSTRAINT "FamilyEventRecipient_sharedById_fkey" FOREIGN KEY ("sharedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyEventLike" ADD CONSTRAINT "FamilyEventLike_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "FamilyEvent"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyEventLike" ADD CONSTRAINT "FamilyEventLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
