import type { FastifyError, FastifyInstance } from "fastify";

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function registerErrorHandler(app: FastifyInstance) {
  app.setNotFoundHandler(async () => {
    throw new AppError(404, "NOT_FOUND", "Recurso não encontrado.");
  });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      if ([401, 403, 404, 429].includes(error.statusCode))
        request.log.warn({ event: "security_denied", code: error.code, method: request.method, route: request.routeOptions.url, userId: request.authUser?.id }, "Requisição recusada");

      return reply
        .code(error.statusCode)
        .send({ error: { code: error.code, message: error.message } });
    }

    const httpError =
      error instanceof Error ? (error as Partial<FastifyError>) : undefined;

    if (httpError?.validation)
      return reply.code(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Confira os campos enviados.",
        },
      });

    if (
      httpError?.statusCode &&
      httpError.statusCode >= 400 &&
      httpError.statusCode < 500
    ) {
      if (httpError.statusCode === 429)
        request.log.warn({ event: "security_denied", code: "RATE_LIMITED", route: request.routeOptions.url }, "Limite de requisições excedido");

      return reply.code(httpError.statusCode).send({
        error: {
          code: httpError.statusCode === 429 ? "RATE_LIMITED" : "BAD_REQUEST",
          message:
            httpError.statusCode === 429
              ? "Muitas tentativas. Aguarde e tente novamente."
              : "Requisição inválida.",
        },
      });
    }

    request.log.error({ err: error }, "Falha ao processar requisição");

    return reply.code(500).send({
      error: {
        code: "INTERNAL_ERROR",
        message: "Não foi possível concluir a operação.",
      },
    });
  });
}
