import { createHash } from "node:crypto";
import type { PrismaClient } from "@prisma/client";
import type { FastifyRateLimitOptions, FastifyRateLimitStore, FastifyRateLimitStoreCtor } from "@fastify/rate-limit";

// Database time and atomic upsert share limits between API instances.
export function requestRateStore(db: PrismaClient): FastifyRateLimitStoreCtor {
  return class RequestRateStore implements FastifyRateLimitStore {
    private readonly scope: string;

    constructor(options: FastifyRateLimitOptions & { groupId?: string } = {}) {
      this.scope = options.groupId ?? "global";
    }

    incr(key: string, callback: (error: Error | null, result?: { current: number; ttl: number }) => void, timeWindow = 60000, max = 100) {
      const hash = createHash("sha256").update(`${this.scope}:${key}`).digest("hex");

      void this.increment(hash, timeWindow, max).then(
        (result) => callback(null, result),
        () => callback(new Error("Shared rate limit unavailable")),
      );
    }

    private async increment(key: string, timeWindow: number, max: number) {
      return db.$transaction(async (tx) => {
        // Bounded cleanup avoids scanning/deleting the entire table per request.
        await tx.$executeRaw`DELETE FROM "RequestThrottle" WHERE "key" IN (
          SELECT "key" FROM "RequestThrottle" WHERE "expiresAt" <= CURRENT_TIMESTAMP
          ORDER BY "expiresAt" LIMIT 100
        )`;
        const [result] = await tx.$queryRaw<{ current: number; ttl: number }[]>`
          INSERT INTO "RequestThrottle" ("key", "attempts", "expiresAt")
          VALUES (${key}, 1, CURRENT_TIMESTAMP + ${timeWindow} * INTERVAL '1 millisecond')
          ON CONFLICT ("key") DO UPDATE SET
            "attempts" = CASE WHEN "RequestThrottle"."expiresAt" <= CURRENT_TIMESTAMP
              THEN 1 ELSE LEAST("RequestThrottle"."attempts" + 1, ${max + 1}) END,
            "expiresAt" = CASE WHEN "RequestThrottle"."expiresAt" <= CURRENT_TIMESTAMP
              THEN CURRENT_TIMESTAMP + ${timeWindow} * INTERVAL '1 millisecond'
              ELSE "RequestThrottle"."expiresAt" END
          RETURNING "attempts" AS current,
            GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - CURRENT_TIMESTAMP)) * 1000))::integer AS ttl`;

        return result;
      });
    }

    child(options: Parameters<FastifyRateLimitStore["child"]>[0]) {
      return new RequestRateStore(options as FastifyRateLimitOptions & { groupId?: string });
    }
  };
}
