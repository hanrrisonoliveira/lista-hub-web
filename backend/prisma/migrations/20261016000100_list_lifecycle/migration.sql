ALTER TABLE "ShoppingList"
  ADD COLUMN "completedAt" TIMESTAMP(3),
  ADD COLUMN "archivedAt" TIMESTAMP(3);

-- Preserve the completed state previously inferred from purchased products.
UPDATE "ShoppingList" AS list
SET "completedAt" = list."updatedAt"
WHERE EXISTS (SELECT 1 FROM "ShoppingItem" WHERE "listId" = list.id)
  AND NOT EXISTS (SELECT 1 FROM "ShoppingItem" WHERE "listId" = list.id AND NOT purchased);

ALTER TABLE "ShoppingList" ADD CONSTRAINT "ShoppingList_archive_requires_completion"
  CHECK ("archivedAt" IS NULL OR "completedAt" IS NOT NULL);
