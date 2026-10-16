-- Export ShoppingList id and category before running.
-- Reapplying assigns Sem categoria; restore the exported labels by list ID.
BEGIN;
ALTER TABLE "ShoppingList" DROP COLUMN "category";
COMMIT;
