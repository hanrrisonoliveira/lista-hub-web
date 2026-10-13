import { createHash, randomBytes } from "node:crypto";
import { Prisma, type PrismaClient } from "@prisma/client";
import { AppError } from "../middlewares/error-handler.js";
import { hashPassword, verifyPassword } from "./password.service.js";
import { predefinedCategories } from "./planning.service.js";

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
  ) {}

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

    await this.db.$transaction([
      this.db.session.deleteMany({
        where: { userId: user.id, expiresAt: { lte: new Date() } },
      }),
      this.db.session.create({
        data: {
          userId: user.id,
          tokenHash: session.tokenHash,
          expiresAt: session.expiresAt,
        },
      }),
    ]);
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
    const session = await this.db.session.findUnique({
      where: { tokenHash: tokenHash(token) },
      include: { user: { select: publicUser } },
    });

    if (!session || session.expiresAt <= new Date())
      throw new AppError(401, "UNAUTHORIZED", "Sessão inválida ou expirada.");

    return session.user;
  }

  async logout(token?: string) {
    if (token)
      await this.db.session.deleteMany({
        where: { tokenHash: tokenHash(token) },
      });
  }
}
