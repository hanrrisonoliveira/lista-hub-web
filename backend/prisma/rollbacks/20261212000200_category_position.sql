-- Exporte antes id e position de Category. As categorias voltam à ordem alfabética.
BEGIN;
ALTER TABLE "Category" DROP COLUMN "position";
COMMIT;
