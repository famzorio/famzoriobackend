-- CreateEnum
CREATE TYPE "TraditionCategory" AS ENUM ('FESTIVALS', 'RECIPES', 'FAMILY_CUSTOMS', 'TRADITIONAL_SKILLS', 'LANGUAGE', 'SONGS', 'FAMILY_VALUES', 'TRADITIONAL_DRESS', 'CULTURAL_PRACTICES', 'ELDER_KNOWLEDGE', 'ANCESTRAL_PLACES', 'FAMILY_OCCUPATION');

-- CreateTable
CREATE TABLE "FamilyTradition" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "category" "TraditionCategory" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT,
    "origin" TEXT,
    "language" TEXT,
    "occasion" TEXT,
    "imageUrl" TEXT,
    "audioUrl" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilyTradition_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FamilyTradition_familyId_idx" ON "FamilyTradition"("familyId");

-- CreateIndex
CREATE INDEX "FamilyTradition_category_idx" ON "FamilyTradition"("category");

-- CreateIndex
CREATE INDEX "FamilyTradition_createdById_idx" ON "FamilyTradition"("createdById");

-- AddForeignKey
ALTER TABLE "FamilyTradition" ADD CONSTRAINT "FamilyTradition_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyTradition" ADD CONSTRAINT "FamilyTradition_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
