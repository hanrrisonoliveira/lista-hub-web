ALTER TABLE "ShoppingItem" ADD COLUMN "purchasedQuantity" INTEGER NOT NULL DEFAULT 0;

UPDATE "ShoppingItem" SET "purchasedQuantity" = "quantity" WHERE "purchased" = true;

ALTER TABLE "ShoppingItem" ADD CONSTRAINT "ShoppingItem_purchasedQuantity_check"
  CHECK ("purchasedQuantity" >= 0 AND "purchasedQuantity" <= 999);
ALTER TABLE "ShoppingItem" ADD CONSTRAINT "ShoppingItem_purchase_state_check"
  CHECK ("purchased" = ("purchasedQuantity" >= "quantity"));
