import assert from "node:assert/strict";
import { test } from "node:test";
import Fastify from "fastify";
import { AppError, registerErrorHandler } from "../src/middlewares/error-handler.mjs";

test("eventos de acesso negado usam a rota sem expor corpo, cookie ou parâmetros", async () => {
  const logs: string[] = [];
  const app = Fastify({ logger: { stream: { write: (chunk: string) => { logs.push(chunk); } } } });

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
  } finally {
    await app.close();
  }
});
