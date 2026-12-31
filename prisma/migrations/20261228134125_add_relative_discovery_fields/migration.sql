-- AlterTable
ALTER TABLE "Privacy" ADD COLUMN     "grandparentSearchEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "mobileSearchEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "birthplace" TEXT,
ADD COLUMN     "grandfatherName" TEXT,
ADD COLUMN     "grandmotherName" TEXT,
ADD COLUMN     "industry" TEXT;
