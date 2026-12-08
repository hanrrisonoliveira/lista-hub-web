import type { FastifyInstance } from "fastify";
import { internalController } from "../controllers/internal.controller.mjs";
import type { PasswordRecoveryService } from "../services/password-recovery.service.mjs";

export function internalRoutes(app: FastifyInstance, recovery: PasswordRecoveryService, cronSecret: string) {
  const controller = internalController(recovery, cronSecret);

  app.get("/api/internal/recovery-emails", {
    config: { rateLimit: { max: 10, timeWindow: "1 minute", groupId: "internal" } },
  }, controller.processRecoveryEmails);
}
