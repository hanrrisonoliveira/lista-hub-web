import type { FastifyReply, FastifyRequest } from "fastify";
import type { AuthService } from "../services/auth.service.mjs";

export const sessionCookie = "listahub_session";

export function requireAuth(service: AuthService) {
  return async (request: FastifyRequest, _reply: FastifyReply) => {
    request.authUser = await service.authenticate(
      request.cookies[sessionCookie],
    );
  };
}

declare module "fastify" {
  interface FastifyRequest {
    authUser: Awaited<ReturnType<AuthService["authenticate"]>> | null;
  }
}
