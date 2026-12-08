import { timingSafeEqual } from "node:crypto";
import type { FastifyRequest } from "fastify";
import { AppError } from "../middlewares/error-handler.mjs";
import type { PasswordRecoveryService } from "../services/password-recovery.service.mjs";

export function internalController(recovery: PasswordRecoveryService, cronSecret: string) {
  const expected = Buffer.from(`Bearer ${cronSecret}`);

  function authorize(request: FastifyRequest) {
    const given = Buffer.from(request.headers.authorization ?? "");

    if (given.length !== expected.length || !timingSafeEqual(given, expected))
      throw new AppError(401, "UNAUTHORIZED", "Acesso não autorizado.");
  }

  return {
    // Vercel Cron calls this with "Authorization: Bearer <CRON_SECRET>".
    async processRecoveryEmails(request: FastifyRequest) {
      authorize(request);
      let failed = false;

      await recovery.processEmails(() => { failed = true; });
      if (failed) request.log.warn({ event: "recovery_email_failed" }, "Envio de recuperação será repetido");

      return { status: failed ? "retry" : "ok" };
    },
  };
}
