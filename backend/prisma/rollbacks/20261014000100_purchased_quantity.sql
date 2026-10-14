-- Export id, quantity, purchasedQuantity and purchased before running this.
-- Partial/extra quantities cannot be represented by the previous schema.
-- Existing purchased flags are preserved, including partial purchases as pending.
-- Stop traffic and restore the previous application version before resuming.
BEGIN;
ALTER TABLE "ShoppingItem" DROP CONSTRAINT "ShoppingItem_purchase_state_check";
ALTER TABLE "ShoppingItem" DROP CONSTRAINT "ShoppingItem_purchasedQuantity_check";
ALTER TABLE "ShoppingItem" DROP COLUMN "purchasedQuantity";
COMMIT;
