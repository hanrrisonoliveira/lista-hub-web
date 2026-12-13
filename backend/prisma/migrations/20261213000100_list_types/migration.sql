-- Existing lists, product categories and templates keep the market behavior.
CREATE TYPE "ListType" AS ENUM ('MARKET', 'SHOPPING', 'CHECKLIST');

ALTER TABLE "ShoppingList" ADD COLUMN "type" "ListType" NOT NULL DEFAULT 'MARKET';

-- Product categories belong to a list type, so "Documentos" never shows up among the market aisles.
ALTER TABLE "Category" ADD COLUMN "type" "ListType" NOT NULL DEFAULT 'MARKET';
DROP INDEX "Category_userId_key_key";
CREATE UNIQUE INDEX "Category_userId_type_key_key" ON "Category"("userId", "type", "key");

-- An account may now keep several templates, listed by creation date.
ALTER TABLE "MonthlyTemplate"
  ADD COLUMN "type" "ListType" NOT NULL DEFAULT 'MARKET',
  ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
DROP INDEX "MonthlyTemplate_userId_key";
CREATE INDEX "MonthlyTemplate_userId_createdAt_idx" ON "MonthlyTemplate"("userId", "createdAt");
