CREATE TABLE "ShoppingList" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "budget" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ShoppingList_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ShoppingList_budget_check" CHECK ("budget" >= 0)
);
CREATE TABLE "ShoppingItem" (
  "id" UUID NOT NULL,
  "listId" UUID NOT NULL,
  "name" VARCHAR(80) NOT NULL,
  "category" VARCHAR(80) NOT NULL DEFAULT 'Sem categoria',
  "brand" VARCHAR(80),
  "alternativeBrand" VARCHAR(80),
  "quantity" INTEGER NOT NULL,
  "price" DECIMAL(12,2) NOT NULL,
  "purchased" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ShoppingItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ShoppingItem_quantity_check" CHECK ("quantity" BETWEEN 1 AND 999),
  CONSTRAINT "ShoppingItem_price_check" CHECK ("price" >= 0)
);
CREATE INDEX "ShoppingList_userId_createdAt_idx" ON "ShoppingList"("userId", "createdAt");
CREATE INDEX "ShoppingItem_listId_createdAt_idx" ON "ShoppingItem"("listId", "createdAt");
ALTER TABLE "ShoppingList" ADD CONSTRAINT "ShoppingList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShoppingItem" ADD CONSTRAINT "ShoppingItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "ShoppingList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
