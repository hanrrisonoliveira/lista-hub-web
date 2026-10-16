import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

test("limites por IP são compartilhados entre instâncias, isolam rotas e ignoram proxy não confiável", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const production = { ...config, nodeEnv: "production", webOrigin: "https://audit.example", trustedProxies: undefined, recoveryWorkerEnabled: false };
  const db = createDatabase(config.databaseUrl);
  const otherDb = createDatabase(config.databaseUrl);
  const first = await buildApp(production, db, false);
  const second = await buildApp(production, otherDb, false);
  const bytes = randomBytes(2);
  const ip = `198.18.${bytes[0]}.${bytes[1]}`;
  const keys = ["register", "login", "change-password"].map((scope) => createHash("sha256").update(`${scope}:${ip}${scope}`).digest("hex"));

  keys.push(createHash("sha256").update(`global:${ip}`).digest("hex"));
  const headers = { origin: production.webOrigin, "x-requested-with": "Listahub" };

  try {
    for (let i = 0; i < 6; i++) {
      const response = await (i % 2 ? first : second).inject({
        method: "POST", url: "/api/auth/register", remoteAddress: ip,
        headers: { ...headers, "x-forwarded-for": `203.0.113.${i + 1}` }, payload: {},
      });

      assert.equal(response.statusCode, i < 5 ? 400 : 429, response.body);
    }

    const responses = await Promise.all(Array.from({ length: 12 }, (_, i) => (i % 2 ? first : second).inject({
      method: "POST", url: "/api/auth/login", remoteAddress: ip, headers, payload: {},
    })));

    assert.equal(responses.filter((response) => response.statusCode === 400).length, 10);
    assert.equal(responses.filter((response) => response.statusCode === 429).length, 2);
    await db.$executeRaw`UPDATE "RequestThrottle" SET "expiresAt" = CURRENT_TIMESTAMP - INTERVAL '1 second' WHERE "key" = ${keys[0]}`;
    const renewed = await first.inject({ method: "POST", url: "/api/auth/register", remoteAddress: ip, headers, payload: {} });

    assert.equal(renewed.statusCode, 400, renewed.body);

    for (let i = 0; i < 6; i++) {
      assert.equal((await first.inject({ method: "GET", url: "/health", remoteAddress: ip })).statusCode, 200);
      const change = await (i % 2 ? first : second).inject({
        method: "POST", url: "/api/auth/change-password", remoteAddress: ip, headers, payload: {},
      });

      assert.equal(change.statusCode, i < 5 ? 400 : 429, change.body);
    }
  } finally {
    await db.requestThrottle.deleteMany({ where: { key: { in: keys } } });
    await first.close();
    await second.close();
  }
});
