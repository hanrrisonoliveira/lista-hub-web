import { createHash, randomBytes } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.mjs";
import { hashPassword, verifyPassword } from "./password.service.mjs";
import { predefinedCategories } from "./planning.service.mjs";

export interface LoginInput {
  email: string;
  password: string;
}
export interface RegisterInput extends LoginInput {
  name: string;
}
export const publicUser = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
} as const;
export const tokenHash = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export class AuthService {
  private readonly dummyHash = hashPassword(randomBytes(32).toString("hex"));
  constructor(
    private readonly db: PrismaClient,
    private readonly ttlDays: number,
    private readonly idleMinutes = 30,
    private readonly maxSessions = 5,
  ) {}

  private async throttleLogin(email: string) {
    const key = tokenHash(email.trim().toLowerCase());

    // Database time and one atomic upsert prevent bypass across processes/IPs.
    await this.db.$executeRaw`DELETE FROM "LoginThrottle" WHERE "expiresAt" <= CURRENT_TIMESTAMP`;
    const [attempt] = await this.db.$queryRaw<{ attempts: number }[]>`
      INSERT INTO "LoginThrottle" ("key", "attempts", "expiresAt")
      VALUES (${key}, 1, CURRENT_TIMESTAMP + INTERVAL '15 minutes')
      ON CONFLICT ("key") DO UPDATE SET
        "attempts" = CASE WHEN "LoginThrottle"."expiresAt" <= CURRENT_TIMESTAMP THEN 1 ELSE LEAST("LoginThrottle"."attempts" + 1, 11) END,
        "expiresAt" = CASE WHEN "LoginThrottle"."expiresAt" <= CURRENT_TIMESTAMP THEN CURRENT_TIMESTAMP + INTERVAL '15 minutes' ELSE "LoginThrottle"."expiresAt" END
      RETURNING "attempts"`;

    if (attempt.attempts > 10)
      throw new AppError(429, "RATE_LIMITED", "Muitas tentativas. Aguarde e tente novamente.");
  }

  private sessionData() {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(Date.now() + this.ttlDays * 86400000);

    return { token, expiresAt, tokenHash: tokenHash(token) };
  }

  async register(input: RegisterInput) {
    const name = input.name.trim();

    if (!name) throw new AppError(400, "VALIDATION_ERROR", "Informe seu nome.");
    const passwordHash = await hashPassword(input.password);
    const session = this.sessionData();

    try {
      const user = await this.db.user.create({
        data: {
          name,
          email: input.email.trim().toLowerCase(),
          passwordHash,
          categories: { create: predefinedCategories.map((name) => ({ name, key: name.toLocaleLowerCase("pt-BR") })) },
          sessions: {
            create: {
              tokenHash: session.tokenHash,
              expiresAt: session.expiresAt,
            },
          },
        },
        select: publicUser,
      });

      return { user, token: session.token, expiresAt: session.expiresAt };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new AppError(
          409,
          "EMAIL_IN_USE",
          "Este e-mail já está cadastrado.",
        );
      }

      throw error;
    }
  }

  async login(input: LoginInput) {
    await this.throttleLogin(input.email);
    const user = await this.db.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
    });
    const valid = await verifyPassword(
      input.password,
      user?.passwordHash ?? (await this.dummyHash),
    );

    if (!user || !valid)
      throw new AppError(
        401,
        "INVALID_CREDENTIALS",
        "E-mail ou senha inválidos.",
      );
    const session = this.sessionData();

    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${user.id}::uuid FOR UPDATE`;
      const current = await tx.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });

      // A reset may have revoked sessions while password verification was running.
      if (current?.passwordHash !== user.passwordHash)
        throw new AppError(401, "INVALID_CREDENTIALS", "E-mail ou senha inválidos.");
      const now = new Date();

      await tx.session.deleteMany({
        where: { userId: user.id, OR: [{ expiresAt: { lte: now } }, { lastSeenAt: { lte: new Date(now.getTime() - this.idleMinutes * 60000) } }] },
      });
      const excess = await tx.session.findMany({
        where: { userId: user.id }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: this.maxSessions - 1, select: { id: true },
      });

      await tx.session.deleteMany({ where: { id: { in: excess.map((session) => session.id) } } });
      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash: session.tokenHash,
          expiresAt: session.expiresAt,
        },
      });
    });
    const { id, name, email, createdAt } = user;

    return {
      user: { id, name, email, createdAt },
      token: session.token,
      expiresAt: session.expiresAt,
    };
  }

  async authenticate(token?: string) {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token))
      throw new AppError(401, "UNAUTHORIZED", "Faça login para continuar.");
    const now = new Date();
    // The conditional write cannot revive an idle/expired or revoked session.
    const touched = await this.db.session.updateMany({
      where: { tokenHash: tokenHash(token), expiresAt: { gt: now }, lastSeenAt: { gt: new Date(now.getTime() - this.idleMinutes * 60000) } },
      data: { lastSeenAt: now },
    });

    if (!touched.count)
      throw new AppError(401, "UNAUTHORIZED", "Sessão inválida ou expirada.");
    const session = await this.db.session.findUnique({
      where: { tokenHash: tokenHash(token) },
      include: { user: { select: publicUser } },
    });

    if (!session || session.expiresAt <= new Date())
      throw new AppError(401, "UNAUTHORIZED", "Sessão inválida ou expirada.");

    return session.user;
  }

  async changePassword(userId: string, token: string, currentPassword: string, password: string) {
    if (password.length < 8 || password.length > 30)
      throw new AppError(400, "VALIDATION_ERROR", "A senha deve ter de 8 a 30 caracteres.");
    const user = await this.db.user.findUnique({ where: { id: userId } });

    if (!user || !await verifyPassword(currentPassword, user.passwordHash))
      throw new AppError(400, "INVALID_CURRENT_PASSWORD", "A senha atual está incorreta.");
    if (currentPassword === password)
      throw new AppError(400, "SAME_PASSWORD", "Escolha uma senha diferente da atual.");
    const passwordHash = await hashPassword(password);
    const session = this.sessionData();

    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId}::uuid FOR UPDATE`;
      const current = await tx.user.findUnique({ where: { id: userId } });
      const now = new Date();
      const active = await tx.session.findUnique({ where: { tokenHash: tokenHash(token) } });

      // Recheck after locking: a concurrent reset/change must not revive a session.
      if (current?.passwordHash !== user.passwordHash || !active || active.userId !== userId || active.expiresAt <= now || active.lastSeenAt <= new Date(now.getTime() - this.idleMinutes * 60000))
        throw new AppError(401, "UNAUTHORIZED", "Sessão inválida ou expirada. Faça login novamente.");
      await tx.user.update({ where: { id: userId }, data: { passwordHash } });
      await tx.session.deleteMany({ where: { userId } });
      await tx.session.create({ data: { userId, tokenHash: session.tokenHash, expiresAt: session.expiresAt } });
      await tx.passwordResetToken.deleteMany({ where: { userId } });
      await tx.recoveryEmail.deleteMany({ where: { userId, kind: "reset" } });
      await tx.recoveryEmail.upsert({
        where: { userId_kind: { userId, kind: "notification" } },
        create: { userId, kind: "notification" }, update: { nextAttemptAt: new Date(), attempts: 0 },
      });
    });

    return { user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt }, token: session.token, expiresAt: session.expiresAt };
  }

  async logout(token?: string) {
    if (token)
      await this.db.session.deleteMany({
        where: { tokenHash: tokenHash(token) },
      });
  }
}
