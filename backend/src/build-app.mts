import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import type { PrismaClient } from "@prisma/client";
import type { Config } from "./config.mjs";
import { createDatabase } from "./database/client.mjs";
import { AppError, registerErrorHandler } from "./middlewares/error-handler.mjs";
import { authRoutes } from "./routes/auth.routes.mjs";
import { AuthService } from "./services/auth.service.mjs";
import { allowedOrigins } from "./middlewares/allowed-origins.mjs";
import { listsRoutes } from "./routes/lists.routes.mjs";
import { ListsService } from "./services/lists.service.mjs";
import { planningRoutes } from "./routes/planning.routes.mjs";
import { PlanningService } from "./services/planning.service.mjs";
import { ListCategoriesService } from "./services/list-categories.service.mjs";
import { listCategoriesRoutes } from "./routes/list-categories.routes.mjs";
import { createRecoveryMailer, type RecoveryMailer } from "./services/email.service.mjs";
import { PasswordRecoveryService } from "./services/password-recovery.service.mjs";
import { securityLogger } from "./middlewares/security-logger.mjs";
import { requestRateStore } from "./services/request-rate-store.mjs";
import { internalRoutes } from "./routes/internal.routes.mjs";

// Keeps a task alive after the response on platforms that freeze idle functions.
export type BackgroundRunner = (task: Promise<unknown>) => void;

export async function buildApp(
  config: Config,
  database?: PrismaClient,
  logger = true,
  recoveryMailer?: RecoveryMailer,
  runInBackground?: BackgroundRunner,
) {
  const db = database ?? createDatabase(config.databaseUrl);
  const app = Fastify({
    logger: logger ? securityLogger : false,
    trustProxy: config.trustedProxies ?? false,
    bodyLimit: 16384,
    ajv: {
      customOptions: {
        removeAdditional: false,
        coerceTypes: false,
        // Decimal amounts such as 18.90 can have a fractional remainder in
        // binary arithmetic when divided by 0.01.
        multipleOfPrecision: 8,
      },
    },
  });

  registerErrorHandler(app);
  await app.register(cookie);
  const origins = allowedOrigins(config);

  // The local Swagger UI is served by the API rather than the Vite origin.
  if (config.nodeEnv === "development") {
    for (const hostname of ["localhost", "127.0.0.1", "[::1]"])
      origins.push(`http://${hostname}:${config.port}`);
  }

  await app.register(cors, { origin: origins, credentials: true });
  await app.register(helmet);
  await app.register(rateLimit, {
    max: 100, timeWindow: "1 minute", skipOnError: false,
    ...(config.nodeEnv === "production" ? { store: requestRateStore(db) } : {}),
  });

  if (config.nodeEnv !== "production") {
    const { registerDocumentation } = await import("./documentation.mjs");

    await registerDocumentation(app);
  }

  app.decorateRequest("authUser", null);
  app.addHook("onRequest", async (request, reply) => {
    if (request.url.startsWith("/api/"))
      reply.header("Cache-Control", "no-store");

    if (!["GET", "HEAD", "OPTIONS"].includes(request.method)) {
      // CORS alone does not prevent requests from changing state. Check origin
      // and a custom header (which requires a browser preflight) before writes.
      if (
        (request.headers.origin && !origins.includes(request.headers.origin)) ||
        request.headers["x-requested-with"] !== "Listahub"
      ) {
        throw new AppError(
          403,
          "FORBIDDEN_ORIGIN",
          "Origem da requisição não permitida.",
        );
      }
    }
  });
  const auth = new AuthService(db, config.sessionTtlDays, config.sessionIdleMinutes, config.maxSessions);
  const mailer = recoveryMailer ?? createRecoveryMailer(config);
  const recovery = new PasswordRecoveryService(db, mailer, config.webOrigin);
  let worker: ReturnType<typeof setInterval> | undefined;
  let processing: Promise<void> | undefined;

  if (mailer && config.recoveryWorkerEnabled !== false) {
    const process = () => {
      if (processing) return;
      processing = recovery.processEmails(() => app.log.warn({ event: "recovery_email_failed" }, "Envio de recuperação será repetido"))
        .catch(() => app.log.error({ event: "recovery_worker_failed" }, "Falha na fila de recuperação"))
        .finally(() => { processing = undefined; });
    };

    app.addHook("onReady", async () => {
      worker = setInterval(process, 5000);
      worker.unref();
      process();
    });
  }

  // Without the timer worker, send queued recovery e-mails right after the
  // response. The response never waits for SMTP, so timing cannot reveal accounts.
  const afterRecoveryRequest = mailer && runInBackground && config.recoveryWorkerEnabled === false
    ? () => runInBackground(recovery.processEmails(() => app.log.warn({ event: "recovery_email_failed" }, "Envio de recuperação será repetido"))
      .catch(() => app.log.error({ event: "recovery_worker_failed" }, "Falha na fila de recuperação")))
    : undefined;

  authRoutes(app, auth, config, recovery, afterRecoveryRequest);
  if (config.cronSecret) internalRoutes(app, recovery, config.cronSecret);
  await listsRoutes(app, new ListsService(db, config.accountLimits), auth);
  await planningRoutes(app, new PlanningService(db, config.accountLimits), auth);
  await listCategoriesRoutes(app, new ListCategoriesService(db), auth);
  app.get("/health", async () => ({ status: "ok" }));
  app.get("/health/ready", async () => {
    await db.$queryRaw`SELECT 1`;

    return { status: "ok" };
  });
  app.addHook("onClose", async () => {
    if (worker) clearInterval(worker);
    await processing;
    await db.$disconnect();
  });

  return app;
}
