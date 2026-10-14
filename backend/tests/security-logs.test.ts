import assert from "node:assert/strict";
import { test } from "node:test";
import Fastify from "fastify";
import { AppError, registerErrorHandler } from "../src/middlewares/error-handler.mjs";
import { securityLogger } from "../src/middlewares/security-logger.mjs";

test("eventos de acesso negado usam a rota sem expor corpo, cookie ou parâmetros", async () => {
  const logs: string[] = [];
  const app = Fastify({ logger: { ...securityLogger, stream: { write: (chunk: string) => { logs.push(chunk); } } } });

  registerErrorHandler(app);
  app.post("/login/:email", async () => { throw new AppError(401, "INVALID_CREDENTIALS", "Credenciais inválidas."); });

  try {
    const result = await app.inject({ method: "POST", url: "/login/private@example.com", headers: { cookie: "session=secret-token" }, payload: { password: "secret-password" } });

    assert.equal(result.statusCode, 401);
    const events = logs.map((line) => JSON.parse(line)).filter((log) => log.event === "security_denied");

    assert.equal(events.length, 1);
    assert.equal(events[0].code, "INVALID_CREDENTIALS");
    assert.equal(events[0].route, "/login/:email");
    assert.doesNotMatch(JSON.stringify(events), /private@example|secret-token|secret-password/);
    assert.doesNotMatch(logs.join(""), /private@example|secret-token|secret-password/);
  } finally {
    await app.close();
  }
});

test("logs automáticos e erros internos omitem query, cabeçalhos, mensagens e causas sensíveis", async () => {
  const logs: string[] = [];
  const app = Fastify({ logger: { ...securityLogger, stream: { write: (chunk: string) => { logs.push(chunk); } } } });

  registerErrorHandler(app);
  app.get("/probe/:value", async () => {
    throw new Error("postgresql://secret-user:secret-password@db secret-token", { cause: new Error("secret-cause") });
  });

  try {
    const response = await app.inject({
      method: "GET", url: "/probe/private-email?token=secret-query",
      headers: { cookie: "session=secret-cookie", authorization: "Bearer secret-auth" },
    });

    assert.equal(response.statusCode, 500);
    assert.doesNotMatch(logs.join(""), /private-email|secret-query|secret-cookie|secret-auth|secret-user|secret-password|secret-token|secret-cause/);
    assert.ok(logs.some((line) => JSON.parse(line).req?.url === "/probe/:value"));
    assert.ok(logs.some((line) => JSON.parse(line).err?.type === "Error"));
    const missing = await app.inject({ method: "GET", url: "/unknown/private-email?token=secret-query" });

    assert.equal(missing.statusCode, 404);
    // Fastify's default not-found message embeds the URL, so suppress its log too.
    assert.doesNotMatch(logs.join(""), /private-email|secret-query/);
  } finally {
    await app.close();
  }
});
