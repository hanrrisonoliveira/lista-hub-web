import type { FastifyReply, FastifyRequest } from "fastify";
import type { Config } from "../config.js";
import { sessionCookie } from "../middlewares/auth.js";
import type {
  AuthService,
  LoginInput,
  RegisterInput,
} from "../services/auth.service.js";

export function authController(service: AuthService, config: Config) {
  const cookieOptions = {
    httpOnly: true,
    secure: config.nodeEnv === "production",
    sameSite: "lax" as const,
    path: "/",
  };

  async function respond(
    reply: FastifyReply,
    result: Awaited<ReturnType<AuthService["login"]>>,
    status: number,
  ) {
    reply.setCookie(sessionCookie, result.token, {
      ...cookieOptions,
      expires: result.expiresAt,
    });

    return reply.code(status).send({ user: result.user });
  }

  return {
    async register(
      request: FastifyRequest<{ Body: RegisterInput }>,
      reply: FastifyReply,
    ) {
      return respond(reply, await service.register(request.body), 201);
    },
    async login(
      request: FastifyRequest<{ Body: LoginInput }>,
      reply: FastifyReply,
    ) {
      return respond(reply, await service.login(request.body), 200);
    },
    async me(request: FastifyRequest, reply: FastifyReply) {
      return reply.send({ user: request.authUser });
    },
    async logout(request: FastifyRequest, reply: FastifyReply) {
      await service.logout(request.cookies[sessionCookie]);
      reply.clearCookie(sessionCookie, cookieOptions);

      return reply.code(204).send();
    },
  };
}
