-- Stop API and email workers first. Export pending jobs if needed.
-- Invalidates outstanding reset links and drops queued notifications/throttles.
-- User password hashes and sessions are preserved; reset passwords stay changed.
BEGIN;
DROP TABLE "RecoveryEmail";
DROP TABLE "RecoveryThrottle";
DROP TABLE "PasswordResetToken";
COMMIT;
