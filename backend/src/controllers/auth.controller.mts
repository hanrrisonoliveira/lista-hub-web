import type { FastifyReply, FastifyRequest } from "fastify";
import type { Config } from "../config.mjs";
import { sessionCookie } from "../middlewares/auth.mjs";
import type { PasswordRecoveryService } from "../services/password-recovery.service.mjs";
import type {
  AuthService,
  LoginInput,
  RegisterInput,
} from "../services/auth.service.mjs";

export function authController(
  service: AuthService,
  config: Config,
  recovery: PasswordRecoveryService,
  afterRecoveryRequest?: () => void,
) {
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
    async changePassword(request: FastifyRequest<{ Body: { currentPassword: string; password: string } }>, reply: FastifyReply) {
      const result = await service.changePassword(request.authUser!.id, request.cookies[sessionCookie]!, request.body.currentPassword, request.body.password);

      request.log.info({ event: "password_change_success", userId: result.user.id }, "Senha alterada e sessão renovada");

      return respond(reply, result, 200);
    },
    async forgotPassword(request: FastifyRequest<{ Body: { email: string } }>, reply: FastifyReply) {
      const result = await recovery.request(request.body.email);

      afterRecoveryRequest?.();

      return reply.code(202).send(result);
    },
    async resetPassword(request: FastifyRequest<{ Body: { token: string; password: string } }>, reply: FastifyReply) {
      await recovery.reset(request.body.token, request.body.password);
      reply.clearCookie(sessionCookie, cookieOptions);
      request.log.info({ event: "password_reset_success" }, "Senha redefinida e sessões revogadas");

      return reply.code(204).send();
    },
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
      const result = await service.login(request.body, request.ip);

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
