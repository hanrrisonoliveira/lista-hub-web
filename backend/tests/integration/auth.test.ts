import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

// Run only against the development/test database: all records created by this
// suite have a unique email and are removed in finally (sessions cascade).
test("cadastro, login, isolamento, logout, expiração, validação e CSRF", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production")
    throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp(config, db, false);
  const email = `test-${randomUUID()}@example.com`;
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };
  const credentials = { email, password: "senha segura de teste" };
  const cookieFrom = (response: { headers: Record<string, unknown> }) =>
    String(response.headers["set-cookie"]).split(";")[0];

  try {
    assert.equal(
      (await app.inject({ method: "GET", url: "/api/auth/me" })).statusCode,
      401,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/api/auth/register",
          payload: { ...credentials, name: "Teste" },
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/api/auth/login",
          headers: { ...headers, origin: "http://evil.example" },
          payload: credentials,
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/api/auth/register",
          headers,
          payload: { ...credentials, name: "Teste", password: "curta" },
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/api/auth/register",
          headers,
          payload: { ...credentials, name: "   " },
        })
      ).statusCode,
      400,
    );
    const registration = await app.inject({
      method: "POST",
      url: "/api/auth/register",
      headers,
      payload: { ...credentials, email: email.toUpperCase(), name: " Teste " },
    });

    assert.equal(registration.statusCode, 201, registration.body);
    assert.equal(registration.json().user.email, email);
    assert.equal(registration.json().user.name, "Teste");
    assert.equal(registration.json().user.passwordHash, undefined);
    assert.equal(registration.headers["cache-control"], "no-store");
    assert.match(String(registration.headers["set-cookie"]), /HttpOnly/);
    const cookie = cookieFrom(registration);

    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/api/auth/me",
          headers: { cookie },
        })
      ).statusCode,
      200,
    );
    const stored = await db.user.findUniqueOrThrow({ where: { email } });

    assert.notEqual(stored.passwordHash, credentials.password);
    const sessions = await db.session.findMany({
      where: { userId: stored.id },
    });

    assert.equal(sessions.length, 1);
    assert.notEqual(sessions[0].tokenHash, cookie.split("=")[1]);
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/api/auth/register",
          headers,
          payload: { ...credentials, name: "Teste" },
        })
      ).statusCode,
      409,
    );
    const wrong = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers,
      payload: { ...credentials, password: "senha incorreta" },
    });
    const missing = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers,
      payload: { ...credentials, email: `missing-${email}` },
    });

    assert.equal(wrong.statusCode, 401);
    assert.equal(missing.statusCode, 401);
    assert.deepEqual(wrong.json(), missing.json());
    const login = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers,
      payload: credentials,
    });

    assert.equal(login.statusCode, 200, login.body);
    const secondCookie = cookieFrom(login);

    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/api/auth/logout",
          headers: { ...headers, cookie },
        })
      ).statusCode,
      204,
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/api/auth/me",
          headers: { cookie },
        })
      ).statusCode,
      401,
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/api/auth/me",
          headers: { cookie: secondCookie },
        })
      ).statusCode,
      200,
    );
    await db.session.updateMany({
      where: { userId: stored.id },
      data: { expiresAt: new Date(0) },
    });
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/api/auth/me",
          headers: { cookie: secondCookie },
        })
      ).statusCode,
      401,
    );
    assert.equal(
      (await app.inject({ method: "POST", url: "/api/auth/logout", headers }))
        .statusCode,
      204,
    );

    for (let index = 0; index < 11; index++) {
      const response = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        headers,
        payload: { ...credentials, password: "senha incorreta" },
      });

      if (index === 10) assert.equal(response.statusCode, 429);
    }
  } finally {
    await db.user.deleteMany({ where: { email } });
    await app.close();
  }
});
