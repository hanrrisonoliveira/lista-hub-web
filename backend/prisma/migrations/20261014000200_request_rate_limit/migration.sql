CREATE TABLE "RequestThrottle" (
  "key" CHAR(64) NOT NULL,
  "attempts" INTEGER NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RequestThrottle_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "RequestThrottle_expiresAt_idx" ON "RequestThrottle"("expiresAt");
