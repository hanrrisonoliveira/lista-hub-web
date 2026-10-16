CREATE TABLE "ListCategory" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "key" VARCHAR(80) NOT NULL,
  CONSTRAINT "ListCategory_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ListCategory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ListCategory_userId_key_key" ON "ListCategory"("userId", "key");

-- Preserve existing names without changing the categories on historical lists.
INSERT INTO "ListCategory" ("id", "userId", "name", "key")
SELECT DISTINCT ON ("userId", lower("category"))
  gen_random_uuid(), "userId", "category", lower("category")
FROM "ShoppingList"
WHERE lower("category") <> 'sem categoria'
ORDER BY "userId", lower("category"), "createdAt", "id";
