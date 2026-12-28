/*
  Warnings:

  - The values [STAFF] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - A unique constraint covering the columns `[staffId]` on the table `Employee` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterEnum and migrate existing roles
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('ADMIN', 'SYSTEM_ADMIN', 'CUSTOMER_SERVICE', 'DEPARTMENT_SUPERVISOR', 'BRANCH_MANAGER', 'TECHNICAL_OFFICER', 'BILLING_OFFICER', 'MANAGEMENT');
ALTER TABLE "Employee" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "Employee" ALTER COLUMN "role" TYPE TEXT USING ("role"::text);
UPDATE "Employee" SET "role" = 'CUSTOMER_SERVICE' WHERE "role" = 'STAFF';
ALTER TABLE "Employee" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "public"."Role_old";
ALTER TABLE "Employee" ALTER COLUMN "role" SET DEFAULT 'CUSTOMER_SERVICE';
COMMIT;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "branch" TEXT,
ADD COLUMN     "staffId" TEXT,
ALTER COLUMN "role" SET DEFAULT 'CUSTOMER_SERVICE';

-- CreateIndex
CREATE UNIQUE INDEX "Employee_staffId_key" ON "Employee"("staffId");
