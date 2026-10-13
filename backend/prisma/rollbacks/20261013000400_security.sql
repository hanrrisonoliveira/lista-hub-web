-- Stop the new backend and restore the previous release before resuming traffic.
-- Previously invalidated sessions remain expired; users must sign in again.
BEGIN;
DROP TABLE "LoginThrottle";
ALTER TABLE "Session" DROP COLUMN "lastSeenAt";
COMMIT;
