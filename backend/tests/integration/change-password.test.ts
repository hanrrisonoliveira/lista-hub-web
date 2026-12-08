import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";
import { tokenHash } from "../../src/services/auth.service.mjs";

test("troca autenticada exige senha atual, renova sessão e invalida outros acessos e recuperação", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp({ ...config, recoveryWorkerEnabled: false }, db, false);
  const email = `change-${randomUUID()}@example.com`;
  const password = "senha original segura";
  const newPassword = "  minha nova senha segura  ";
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };
  const cookieFrom = (response: { headers: Record<string, unknown> }) => String(response.headers["set-cookie"]).split(";")[0];
  let attempt = 0;
  const change = (cookie: string, currentPassword = password, next = newPassword) => app.inject({
    method: "POST", url: "/api/auth/change-password", remoteAddress: `192.0.2.${++attempt}`,
    headers: { ...headers, cookie }, payload: { currentPassword, password: next },
  });
  const me = (cookie: string) => app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } });

  try {
    const registration = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { name: "Teste", email, password } });

    assert.equal(registration.statusCode, 201, registration.body);
    const userId = registration.json().user.id;
    const cookie = cookieFrom(registration);
    const second = await app.inject({ method: "POST", url: "/api/auth/login", headers, payload: { email, password } });
    const secondCookie = cookieFrom(second);

    await db.passwordResetToken.create({ data: { userId, tokenHash: tokenHash("pending-reset"), expiresAt: new Date(Date.now() + 60000) } });
    await db.recoveryEmail.create({ data: { userId, kind: "reset" } });
    assert.equal((await change("")).statusCode, 401);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/change-password", headers: { cookie }, payload: { currentPassword: password, password: newPassword } })).statusCode, 403);
    assert.equal((await change(cookie, "incorreta")).json().error.code, "INVALID_CURRENT_PASSWORD");
    assert.equal((await change(cookie, password, "curta")).statusCode, 400);
    assert.equal((await change(cookie, password, "x".repeat(65))).statusCode, 400);
    assert.equal((await change(cookie, password, password)).json().error.code, "SAME_PASSWORD");
    assert.equal((await me(cookie)).statusCode, 200);
    assert.equal(await db.passwordResetToken.count({ where: { userId } }), 1);
    const result = await change(cookie);

    assert.equal(result.statusCode, 200, result.body);
    assert.deepEqual(result.json().user, registration.json().user);
    const renewed = cookieFrom(result);

    assert.notEqual(renewed, cookie);
    assert.match(String(result.headers["set-cookie"]), /HttpOnly/);
    assert.equal((await me(renewed)).statusCode, 200);
    assert.equal((await me(cookie)).statusCode, 401);
    assert.equal((await me(secondCookie)).statusCode, 401);
    assert.equal(await db.passwordResetToken.count({ where: { userId } }), 0);
    assert.equal(await db.recoveryEmail.count({ where: { userId, kind: "reset" } }), 0);
    assert.equal(await db.session.count({ where: { userId } }), 1);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/login", headers, payload: { email, password } })).statusCode, 401);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/login", headers, payload: { email, password: newPassword } })).statusCode, 200);
    await db.session.updateMany({ where: { userId }, data: { expiresAt: new Date(0) } });
    assert.equal((await change(renewed, newPassword, "outra senha segura")).statusCode, 401);
  } finally {
    await db.user.deleteMany({ where: { email } });
    await app.close();
  }
});
