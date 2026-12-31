-- CreateEnum
CREATE TYPE "FamilyPersonLifeStatus" AS ENUM ('ALIVE', 'DECEASED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "FamilyPersonStatus" AS ENUM ('UNVERIFIED', 'INVITATION_PENDING', 'VERIFIED', 'DECEASED');

-- CreateEnum
CREATE TYPE "FamilyPersonInviteStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'CANCELLED');

-- CreateTable
CREATE TABLE "FamilyPerson" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "linkedUserId" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT,
    "displayName" TEXT NOT NULL,
    "gender" "Gender",
    "dateOfBirth" TIMESTAMP(3),
    "dateOfDeath" TIMESTAMP(3),
    "lifeStatus" "FamilyPersonLifeStatus" NOT NULL DEFAULT 'UNKNOWN',
    "status" "FamilyPersonStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "invitedEmail" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilyPerson_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyPersonRelationship" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "personAId" TEXT NOT NULL,
    "personBId" TEXT NOT NULL,
    "personARelation" "RelationshipType" NOT NULL,
    "personBRelation" "RelationshipType" NOT NULL,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilyPersonRelationship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyPersonInvite" (
    "id" TEXT NOT NULL,
    "familyPersonId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "invitedEmail" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "status" "FamilyPersonInviteStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "emailVerifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilyPersonInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FamilyPerson_familyId_idx" ON "FamilyPerson"("familyId");

-- CreateIndex
CREATE INDEX "FamilyPerson_linkedUserId_idx" ON "FamilyPerson"("linkedUserId");

-- CreateIndex
CREATE INDEX "FamilyPerson_firstName_lastName_idx" ON "FamilyPerson"("firstName", "lastName");

-- CreateIndex
CREATE INDEX "FamilyPerson_status_idx" ON "FamilyPerson"("status");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyPerson_familyId_linkedUserId_key" ON "FamilyPerson"("familyId", "linkedUserId");

-- CreateIndex
CREATE INDEX "FamilyPersonRelationship_familyId_idx" ON "FamilyPersonRelationship"("familyId");

-- CreateIndex
CREATE INDEX "FamilyPersonRelationship_personAId_idx" ON "FamilyPersonRelationship"("personAId");

-- CreateIndex
CREATE INDEX "FamilyPersonRelationship_personBId_idx" ON "FamilyPersonRelationship"("personBId");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyPersonRelationship_familyId_personAId_personBId_key" ON "FamilyPersonRelationship"("familyId", "personAId", "personBId");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyPersonInvite_tokenHash_key" ON "FamilyPersonInvite"("tokenHash");

-- CreateIndex
CREATE INDEX "FamilyPersonInvite_familyPersonId_idx" ON "FamilyPersonInvite"("familyPersonId");

-- CreateIndex
CREATE INDEX "FamilyPersonInvite_senderId_idx" ON "FamilyPersonInvite"("senderId");

-- CreateIndex
CREATE INDEX "FamilyPersonInvite_invitedEmail_idx" ON "FamilyPersonInvite"("invitedEmail");

-- CreateIndex
CREATE INDEX "FamilyPersonInvite_status_idx" ON "FamilyPersonInvite"("status");

-- AddForeignKey
ALTER TABLE "FamilyPerson" ADD CONSTRAINT "FamilyPerson_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPerson" ADD CONSTRAINT "FamilyPerson_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPerson" ADD CONSTRAINT "FamilyPerson_linkedUserId_fkey" FOREIGN KEY ("linkedUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPersonRelationship" ADD CONSTRAINT "FamilyPersonRelationship_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPersonRelationship" ADD CONSTRAINT "FamilyPersonRelationship_personAId_fkey" FOREIGN KEY ("personAId") REFERENCES "FamilyPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPersonRelationship" ADD CONSTRAINT "FamilyPersonRelationship_personBId_fkey" FOREIGN KEY ("personBId") REFERENCES "FamilyPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPersonRelationship" ADD CONSTRAINT "FamilyPersonRelationship_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPersonInvite" ADD CONSTRAINT "FamilyPersonInvite_familyPersonId_fkey" FOREIGN KEY ("familyPersonId") REFERENCES "FamilyPerson"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyPersonInvite" ADD CONSTRAINT "FamilyPersonInvite_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
