-- Destructive: requires a verified backup/export of catalogs and templates.
-- Shopping lists and products are preserved. Stop traffic first.
BEGIN;
DROP TABLE "MonthlyTemplateItem";
DROP TABLE "MonthlyTemplate";
DROP TABLE "Brand";
DROP TABLE "Category";
COMMIT;
