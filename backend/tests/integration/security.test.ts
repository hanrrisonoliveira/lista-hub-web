import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";
import { loginLimits, tokenHash } from "../../src/services/auth.service.mjs";

test("cotas resistem à concorrência e cadastros implícitos revertem atomicamente", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp({ ...config, accountLimits: { maxLists: 2, maxCategories: 2, maxBrands: 1 } }, db, false);
  const email = `quota-${randomUUID()}@example.com`;
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };

  try {
    const registration = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { email, name: "Teste", password: "senha segura de teste" } });

    assert.equal(registration.statusCode, 201, registration.body);
    const own = { ...headers, cookie: String(registration.headers["set-cookie"]).split(";")[0] };
    const product = { name: "Produto", quantity: 1, price: 1 };
    const created = await app.inject({ method: "POST", url: "/api/lists", headers: own, payload: { name: "Limite", items: Array.from({ length: 499 }, () => product) } });

    assert.equal(created.statusCode, 201, created.body);
    const id = created.json().list.id;
    const additions = await Promise.all([0, 1].map(() => app.inject({ method: "POST", url: `/api/lists/${id}/items`, headers: own, payload: product })));

    assert.deepEqual(additions.map((r) => r.statusCode).sort(), [201, 409]);
    assert.equal(await db.shoppingItem.count({ where: { listId: id } }), 500);
    const lists = await Promise.all([0, 1].map(() => app.inject({ method: "POST", url: "/api/lists", headers: own, payload: { name: "Concorrente" } })));

    assert.deepEqual(lists.map((r) => r.statusCode).sort(), [201, 409]);
    assert.equal((await app.inject({ method: "POST", url: "/api/brands", headers: own, payload: { name: "A" } })).statusCode, 201);
    assert.equal((await app.inject({ method: "POST", url: "/api/brands", headers: own, payload: { name: "a" } })).statusCode, 201);
    const template = await app.inject({ method: "PUT", url: "/api/monthly-template", headers: own, payload: { name: "Reverter", items: [{ ...product, brand: "B" }] } });

    assert.equal(template.statusCode, 409, template.body);
    assert.equal(template.json().error.code, "QUOTA_EXCEEDED");
    assert.deepEqual((await app.inject({ method: "GET", url: "/api/monthly-template", headers: own })).json().template.items, []);
    assert.deepEqual((await app.inject({ method: "GET", url: "/api/brands", headers: own })).json().brands, ["A"]);
    assert.equal((await app.inject({ method: "POST", url: "/api/categories", headers: own, payload: { name: "Extra" } })).statusCode, 201);
    const itemId = created.json().list.items[0].id;

    assert.equal((await app.inject({ method: "PATCH", url: `/api/lists/${id}/items/${itemId}`, headers: own, payload: { category: "Excesso" } })).statusCode, 409);
    assert.equal((await db.shoppingItem.findUniqueOrThrow({ where: { id: itemId } })).category, "Sem categoria");
  } finally {
    await db.user.deleteMany({ where: { email } });
    await app.close();
  }
});

test("limite de login por conta persiste entre instâncias e sessões expiram sem reativação", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp({ ...config, sessionIdleMinutes: 1, maxSessions: 2 }, db, false);
  const second = await buildApp(config, createDatabase(config.databaseUrl), false);
  const email = `session-${randomUUID()}@example.com`;
  const missing = `missing-${randomUUID()}@example.com`;
  const throttleKeys = [tokenHash(missing), ...["192.0.2.1", "192.0.2.2", "192.0.2.3"].map((ip) => tokenHash(`${missing}|${ip}`))];
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };
  const credentials = { email, password: "senha segura de teste" };

  try {
    const registration = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { ...credentials, name: "Teste" } });

    assert.equal(registration.statusCode, 201, registration.body);
    const oldCookie = String(registration.headers["set-cookie"]).split(";")[0];
    const logins = await Promise.all([0, 1, 2, 3].map(() => app.inject({ method: "POST", url: "/api/auth/login", headers, payload: credentials })));

    for (const login of logins) assert.equal(login.statusCode, 200, login.body);
    const userId = registration.json().user.id;

    assert.equal(await db.session.count({ where: { userId } }), 2);
    assert.equal((await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie: oldCookie } })).statusCode, 401);
    const sessions = await db.session.findMany({ where: { userId } });
    const active = logins.find((r) => sessions.some((s) => s.tokenHash === tokenHash(String(r.headers["set-cookie"]).split(";")[0].split("=")[1])))!;
    const cookie = String(active.headers["set-cookie"]).split(";")[0];
    const hash = tokenHash(cookie.split("=")[1]);
    const stale = new Date(Date.now() - 120000);

    await db.session.update({ where: { tokenHash: hash }, data: { lastSeenAt: stale } });
    assert.equal((await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).statusCode, 401);
    assert.equal((await db.session.findUniqueOrThrow({ where: { tokenHash: hash } })).lastSeenAt.getTime(), stale.getTime());

    const login = (instance: typeof app, ip: string, address = missing) =>
      instance.inject({ method: "POST", url: "/api/auth/login", headers, remoteAddress: ip, payload: { email: address, password: credentials.password } });

    // Guessing from one origin is blocked across instances and e-mail casing.
    for (let i = 0; i <= loginLimits.perOrigin; i++) {
      const response = await login(i % 2 ? app : second, "192.0.2.1", i % 2 ? missing.toUpperCase() : missing);

      assert.equal(response.statusCode, i < loginLimits.perOrigin ? 401 : 429, response.body);
      if (i === loginLimits.perOrigin) assert.equal(response.json().error.code, "RATE_LIMITED");
    }

    // Someone else's failures do not lock the owner out from their own origin.
    assert.equal((await login(app, "192.0.2.2")).statusCode, 401);
    // Guessing spread across many IPs still hits the per-account limit.
    await db.loginThrottle.update({ where: { key: tokenHash(missing) }, data: { attempts: loginLimits.perAccount } });
    assert.equal((await login(second, "192.0.2.3")).statusCode, 429);

    await db.loginThrottle.updateMany({ where: { key: { in: throttleKeys } }, data: { expiresAt: stale } });
    assert.equal((await login(second, "192.0.2.1")).statusCode, 401);
  } finally {
    await db.user.deleteMany({ where: { email } });
    await db.loginThrottle.deleteMany({ where: { key: { in: [tokenHash(email), ...throttleKeys] } } });
    await second.close();
    await app.close();
  }
});
