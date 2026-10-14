-- Stop API instances first and restore the previous application version.
-- Drops short-lived request counters only; account-level throttles stay intact.
BEGIN;
DROP TABLE "RequestThrottle";
COMMIT;
