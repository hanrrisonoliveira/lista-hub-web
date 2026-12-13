-- Exporte antes categorias e modelos (com itens) que não são MARKET, os modelos MARKET extras e o type das listas. Listas SHOPPING/CHECKLIST e seus itens viram listas comuns.
BEGIN;
DELETE FROM "Category" WHERE "type" <> 'MARKET';
DELETE FROM "MonthlyTemplate" WHERE "type" <> 'MARKET';
DELETE FROM "MonthlyTemplate" AS extra USING "MonthlyTemplate" AS kept WHERE extra."userId" = kept."userId" AND (kept."createdAt" < extra."createdAt" OR (kept."createdAt" = extra."createdAt" AND kept."id" < extra."id"));
DROP INDEX "Category_userId_type_key_key";
DROP INDEX "MonthlyTemplate_userId_createdAt_idx";
ALTER TABLE "ShoppingList" DROP COLUMN "type";
ALTER TABLE "Category" DROP COLUMN "type";
ALTER TABLE "MonthlyTemplate" DROP COLUMN "type";
ALTER TABLE "MonthlyTemplate" DROP COLUMN "createdAt";
DROP TYPE "ListType";
CREATE UNIQUE INDEX "Category_userId_key_key" ON "Category"("userId", "key");
CREATE UNIQUE INDEX "MonthlyTemplate_userId_key" ON "MonthlyTemplate"("userId");
COMMIT;
