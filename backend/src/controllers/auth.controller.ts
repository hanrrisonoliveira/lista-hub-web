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
      const result = await service.register(request.body);

      request.log.info({ event: "registration_success", userId: result.user.id }, "Conta criada");

      return respond(reply, result, 201);
    },
    async login(
      request: FastifyRequest<{ Body: LoginInput }>,
      reply: FastifyReply,
    ) {
      const result = await service.login(request.body);

      request.log.info({ event: "login_success", userId: result.user.id }, "Sessão criada");

      return respond(reply, result, 200);
    },
    async me(request: FastifyRequest, reply: FastifyReply) {
      return reply.send({ user: request.authUser });
    },
    async logout(request: FastifyRequest, reply: FastifyReply) {
      await service.logout(request.cookies[sessionCookie]);
      reply.clearCookie(sessionCookie, cookieOptions);
      request.log.info({ event: "logout_success" }, "Logout concluído");

      return reply.code(204).send();
    },
  };
}
