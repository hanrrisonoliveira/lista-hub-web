import type { FastifyInstance } from "fastify";
import { waitUntil } from "@vercel/functions";
import { buildApp } from "./build-app.mjs";
import { loadConfig } from "./config.mjs";

const config = loadConfig();

// Vercel Functions cannot keep the recovery queue timer running reliably.
// Each recovery request processes the queue with waitUntil, and Vercel Cron
// calls /api/internal/recovery-emails to retry failed deliveries.
const onVercel = process.env.VERCEL === "1";

if (onVercel) config.recoveryWorkerEnabled = false;

const app: FastifyInstance = await buildApp(config, undefined, true, undefined, onVercel ? waitUntil : undefined);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void app.close().catch((error) => {
      app.log.error(error);
      process.exitCode = 1;
    });
  });
}

// The platform intercepts listen(); awaiting it at module scope can block import.
void app.listen({ host: config.host, port: config.port }).catch(async (error) => {
  app.log.error(error);
  await app.close();
  process.exitCode = 1;
});
