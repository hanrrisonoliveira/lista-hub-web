-- Exporte antes id e note de ShoppingItem e MonthlyTemplateItem.
BEGIN;
ALTER TABLE "MonthlyTemplateItem" DROP COLUMN "note";
ALTER TABLE "ShoppingItem" DROP COLUMN "note";
COMMIT;
