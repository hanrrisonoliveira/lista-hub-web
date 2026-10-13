import type { FastifyInstance } from "fastify";
import { buildApp } from "./build-app.mjs";
import { loadConfig } from "./config.mjs";

const config = loadConfig();

// Vercel Functions cannot keep the recovery queue timer running reliably.
// Process the PostgreSQL queue with an external worker instead.
if (process.env.VERCEL === "1") config.recoveryWorkerEnabled = false;

const app: FastifyInstance = await buildApp(config);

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
