-- Destructive: requires a verified backup/export of lists and products.
-- Roll back all dependent migrations first, with traffic stopped.
BEGIN;
DROP TABLE "ShoppingItem";
DROP TABLE "ShoppingList";
COMMIT;
