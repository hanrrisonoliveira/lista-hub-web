-- Export ShoppingList id, completedAt and archivedAt before running.
-- Finalization and archive dates cannot be reconstructed from products.
BEGIN;
ALTER TABLE "ShoppingList" DROP CONSTRAINT "ShoppingList_archive_requires_completion";
ALTER TABLE "ShoppingList" DROP COLUMN "archivedAt", DROP COLUMN "completedAt";
COMMIT;
