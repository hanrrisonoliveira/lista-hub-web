import type { FastifyRequest } from "fastify";

export const securityLogger = {
  redact: ["req.headers.cookie", "req.headers.authorization", 'res.headers["set-cookie"]'],
  serializers: {
    req(request: FastifyRequest) {
      // Route templates omit both query strings and user-controlled path values.
      return { method: request.method, url: request.routeOptions?.url ?? "[unmatched]" };
    },
    err(error: unknown) {
      // Provider messages, stacks and causes may contain credentials or SQL values.
      const status = error instanceof Error ? (error as Error & { statusCode?: number }).statusCode : undefined;

      return { type: "Error", message: "Internal error", stack: "", ...(typeof status === "number" ? { statusCode: status } : {}) };
    },
  },
};
