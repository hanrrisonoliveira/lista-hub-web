import { randomBytes } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import type { PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import { tokenHash } from "./auth.service.mjs";
import { hashPassword } from "./password.service.mjs";
import type { RecoveryMailer } from "./email.service.mjs";

export const recoveryMessage = "Se esse e-mail estiver cadastrado, enviaremos um link de recuperação.";
const invalidToken = () => new AppError(400, "INVALID_RESET_TOKEN", "O link é inválido ou expirou. Solicite uma nova recuperação.");

export class PasswordRecoveryService {
  constructor(
    private readonly db: PrismaClient,
    private readonly mailer: RecoveryMailer | undefined,
    private readonly webOrigin: string,
  ) {}

  async request(email: string) {
    if (!this.mailer) throw new AppError(503, "RECOVERY_UNAVAILABLE", "A recuperação está temporariamente indisponível. Tente novamente mais tarde.");
    const normalized = email.trim().toLowerCase();
    const key = tokenHash(normalized);
    const minimumResponse = delay(300);

    try {
      await this.db.$transaction(async (tx) => {
        await tx.$executeRaw`DELETE FROM "RecoveryThrottle" WHERE "expiresAt" <= CURRENT_TIMESTAMP`;
        const [attempt] = await tx.$queryRaw<{ attempts: number }[]>`
          INSERT INTO "RecoveryThrottle" ("key", "attempts", "expiresAt")
          VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
          ON CONFLICT ("key") DO UPDATE SET "attempts" = LEAST("RecoveryThrottle"."attempts" + 1, 4)
          RETURNING "attempts"`;
        const user = await tx.user.findUnique({ where: { email: normalized }, select: { id: true } });

        // Same response for unknown, accepted and account-throttled requests.
        // SMTP runs separately so delivery latency cannot reveal an account.
        if (user && attempt.attempts <= 3)
          await tx.recoveryEmail.upsert({
            where: { userId_kind: { userId: user.id, kind: "reset" } },
            create: { userId: user.id, kind: "reset" }, update: {},
          });
      });
    } finally {
      await minimumResponse;
    }

    return { message: recoveryMessage };
  }

  async reset(token: string, password: string) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw invalidToken();
    if (password.length < 8 || password.length > 30)
      throw new AppError(400, "VALIDATION_ERROR", "A senha deve ter de 8 a 30 caracteres.");
    const hash = tokenHash(token);
    const passwordHash = await hashPassword(password);

    await this.db.$transaction(async (tx) => {
      const reset = await tx.passwordResetToken.findUnique({ where: { tokenHash: hash } });

      if (!reset) throw invalidToken();
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${reset.userId}::uuid FOR UPDATE`;
      const consumed = await tx.passwordResetToken.deleteMany({
        where: { tokenHash: hash, userId: reset.userId, expiresAt: { gt: new Date() } },
      });

      if (!consumed.count) throw invalidToken();
      await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId: reset.userId } });
      await tx.passwordResetToken.deleteMany({ where: { userId: reset.userId } });
      await tx.recoveryEmail.deleteMany({ where: { userId: reset.userId, kind: "reset" } });
      await tx.recoveryEmail.upsert({
        where: { userId_kind: { userId: reset.userId, kind: "notification" } },
        create: { userId: reset.userId, kind: "notification" }, update: { nextAttemptAt: new Date(), attempts: 0 },
      });
    });
  }

  async processEmails(onFailure: () => void = () => {}) {
    if (!this.mailer) return;
    const now = new Date();

    await this.db.passwordResetToken.deleteMany({ where: { expiresAt: { lte: now } } });
    await this.db.recoveryEmail.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - 3600000) } } });
    const jobs = await this.db.recoveryEmail.findMany({
      where: { nextAttemptAt: { lte: now } }, orderBy: { createdAt: "asc" }, take: 5,
      include: { user: { select: { email: true } } },
    });

    for (const job of jobs) {
      const claim = await this.db.recoveryEmail.updateMany({
        where: { id: job.id, attempts: job.attempts, nextAttemptAt: { lte: new Date() } },
        data: { nextAttemptAt: new Date(Date.now() + 120000), attempts: { increment: 1 } },
      });

      if (!claim.count) continue;
      let hash: string | undefined;

      try {
        if (job.kind === "reset") {
          const token = randomBytes(32).toString("base64url");

          hash = tokenHash(token);
          const created = await this.db.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${job.userId}::uuid FOR UPDATE`;

            if (!await tx.recoveryEmail.findUnique({ where: { id: job.id } })) return false;
            await tx.passwordResetToken.deleteMany({ where: { userId: job.userId } });
            await tx.passwordResetToken.create({ data: {
              userId: job.userId, tokenHash: hash!, expiresAt: new Date(Date.now() + 15 * 60000),
            } });

            return true;
          });

          if (!created) continue;
          // Only the hash is persisted; plaintext exists only during SMTP delivery.
          const url = new URL(this.webOrigin);

          url.pathname = "/redefinir-senha";
          url.hash = `token=${token}`;
          await this.mailer.sendReset(job.user.email, url.toString());
        } else {
          await this.mailer.sendNotification(job.user.email);
        }

        await this.db.recoveryEmail.deleteMany({ where: { id: job.id, attempts: job.attempts + 1 } });
      } catch {
        if (hash) await this.db.passwordResetToken.deleteMany({ where: { tokenHash: hash } });

        if (job.attempts >= 4) {
          await this.db.recoveryEmail.deleteMany({ where: { id: job.id } });
        } else {
          await this.db.recoveryEmail.updateMany({
            where: { id: job.id, attempts: job.attempts + 1 },
            data: { nextAttemptAt: new Date(Date.now() + 5000 * 2 ** job.attempts) },
          });
        }

        // Never log SMTP errors, recipients or links: errors may include secrets.
        onFailure();
      }
    }
  }
}
