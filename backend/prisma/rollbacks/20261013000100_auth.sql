-- Destructive: requires a verified backup/export of users and sessions.
-- Roll back all dependent migrations first, with traffic stopped.
BEGIN;
DROP TABLE "Session";
DROP TABLE "User";
COMMIT;
