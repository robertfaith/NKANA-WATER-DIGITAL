-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "gisCheckedAt" TIMESTAMP(3);

-- The made-up branch names become real ones, for the sample records that used them
UPDATE "Customer" SET "branch" = CASE "branch" WHEN 'Main Branch' THEN 'Nkana East' WHEN 'North Branch' THEN 'Chimwemwe' WHEN 'South Branch' THEN 'Ndeke' WHEN 'East Branch' THEN 'Kwacha' ELSE "branch" END;
UPDATE "Complaint" SET "branch" = CASE "branch" WHEN 'Main Branch' THEN 'Nkana East' WHEN 'North Branch' THEN 'Chimwemwe' WHEN 'South Branch' THEN 'Ndeke' WHEN 'East Branch' THEN 'Kwacha' ELSE "branch" END;
UPDATE "Employee" SET "branch" = CASE "branch" WHEN 'Main Branch' THEN 'Nkana East' WHEN 'North Branch' THEN 'Chimwemwe' WHEN 'South Branch' THEN 'Ndeke' WHEN 'East Branch' THEN 'Kwacha' ELSE "branch" END WHERE "branch" IS NOT NULL;
UPDATE "Outage" SET "branch" = CASE "branch" WHEN 'Main Branch' THEN 'Nkana East' WHEN 'North Branch' THEN 'Chimwemwe' WHEN 'South Branch' THEN 'Ndeke' WHEN 'East Branch' THEN 'Kwacha' ELSE "branch" END WHERE "branch" IS NOT NULL;
UPDATE "Application" SET "branch" = CASE "branch" WHEN 'Main Branch' THEN 'Nkana East' WHEN 'North Branch' THEN 'Chimwemwe' WHEN 'South Branch' THEN 'Ndeke' WHEN 'East Branch' THEN 'Kwacha' ELSE "branch" END WHERE "branch" IS NOT NULL;
