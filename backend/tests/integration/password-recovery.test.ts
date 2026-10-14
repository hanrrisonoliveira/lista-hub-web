import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { PasswordRecoveryService } from "../../src/services/password-recovery.service.mjs";
import { tokenHash } from "../../src/services/auth.service.mjs";
import { verifyPassword } from "../../src/services/password.service.mjs";
import type { RecoveryMailer } from "../../src/services/email.service.mjs";

test("recuperação preserva privacidade, entrega e repete e-mails, expira links e revoga sessões atomicamente", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  // Isolate the queue from the running server and other integration suites.
  const schema = `recovery_${randomUUID().replaceAll("-", "")}`;
  const administrator = new Client({ connectionString: config.databaseUrl });

  await administrator.connect();
  await administrator.query(`CREATE SCHEMA "${schema}"`);
  await administrator.query(`SET search_path TO "${schema}"`);
  const migrations = new URL("../../prisma/migrations/", import.meta.url);
  const directories = (await readdir(migrations, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();

  for (const directory of directories)
    await administrator.query(await readFile(new URL(`${directory}/migration.sql`, migrations), "utf8"));
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: config.databaseUrl, options: `-c search_path=${schema}` }, { schema }) });
  const email = `recovery-${randomUUID()}@example.com`;
  const missing = `missing-${randomUUID()}@example.com`;
  const deliveries: string[] = [];
  const notifications: string[] = [];
  let fail = false;
  const mailer: RecoveryMailer = {
    sendReset: async (to, url) => {
      if (fail) throw new Error("SMTP indisponível");
      if (to === email) deliveries.push(url);
    },
    sendNotification: async (to) => { notifications.push(to); },
  };
  const app = await buildApp({ ...config, recoveryWorkerEnabled: false }, db, false, mailer);
  const recovery = new PasswordRecoveryService(db, mailer, config.webOrigin);
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };
  const password = "senha original segura";
  const newPassword = "  nova senha segura  ";
  const forgot = (address: string) => app.inject({ method: "POST", url: "/api/auth/forgot-password", headers, payload: { email: address } });
  const reset = (token: string, value = newPassword) => app.inject({ method: "POST", url: "/api/auth/reset-password", headers, payload: { token, password: value } });
  const lastToken = () => new URLSearchParams(new URL(deliveries.at(-1)!).hash.slice(1)).get("token")!;

  try {
    const registration = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { name: "Teste", email, password } });

    assert.equal(registration.statusCode, 201, registration.body);
    const userId = registration.json().user.id;
    const cookie = String(registration.headers["set-cookie"]).split(";")[0];

    assert.equal((await app.inject({ method: "POST", url: "/api/auth/forgot-password", payload: { email } })).statusCode, 403);
    const known = await forgot(email.toUpperCase());
    const unknown = await forgot(missing);

    assert.equal(known.statusCode, 202);
    assert.equal(unknown.statusCode, 202);
    assert.equal(known.body, unknown.body);
    assert.equal(known.headers["cache-control"], "no-store");
    assert.equal(deliveries.length, 0, "SMTP deve estar fora da requisição");
    assert.equal(await db.recoveryEmail.count({ where: { userId, kind: "reset" } }), 1);
    fail = true;
    let failures = 0;

    await recovery.processEmails(() => { failures++; });
    assert.ok(failures >= 1);
    assert.equal(await db.passwordResetToken.count({ where: { userId } }), 0);
    assert.equal(await db.recoveryEmail.count({ where: { userId } }), 1);
    fail = false;
    await db.recoveryEmail.updateMany({ where: { userId }, data: { nextAttemptAt: new Date(0) } });
    await recovery.processEmails();
    assert.equal(deliveries.length, 1);
    assert.equal(new URL(deliveries[0]).origin, config.webOrigin);
    assert.equal(new URL(deliveries[0]).pathname, "/redefinir-senha");
    assert.equal(new URL(deliveries[0]).search, "");
    assert.match(deliveries[0], /#token=/);
    const token = lastToken();
    const stored = await db.passwordResetToken.findUniqueOrThrow({ where: { tokenHash: tokenHash(token) } });

    assert.notEqual(stored.tokenHash, token);
    assert.ok(stored.expiresAt.getTime() > Date.now() + 14 * 60000);
    assert.equal((await reset(token, "curta")).statusCode, 400);
    assert.equal(await db.passwordResetToken.count({ where: { userId } }), 1);
    await db.passwordResetToken.update({ where: { id: stored.id }, data: { expiresAt: new Date(0) } });
    assert.equal((await reset(token)).json().error.code, "INVALID_RESET_TOKEN");
    await db.recoveryThrottle.deleteMany({ where: { key: tokenHash(email) } });
    assert.equal((await forgot(email)).statusCode, 202);
    await recovery.processEmails();
    assert.notEqual(lastToken(), token);
    const activeToken = lastToken();
    const concurrent = await Promise.all([reset(activeToken), reset(activeToken)]);

    assert.deepEqual(concurrent.map((response) => response.statusCode).sort(), [204, 400]);
    assert.equal(await db.session.count({ where: { userId } }), 0);
    assert.equal(await db.passwordResetToken.count({ where: { userId } }), 0);
    assert.equal((await reset(activeToken)).json().error.code, "INVALID_RESET_TOKEN");
    assert.equal((await app.inject({ method: "GET", url: "/api/auth/me", headers: { cookie } })).statusCode, 401);
    const user = await db.user.findUniqueOrThrow({ where: { id: userId } });

    assert.ok(await verifyPassword(newPassword, user.passwordHash));
    assert.ok(!await verifyPassword(password, user.passwordHash));
    await recovery.processEmails();
    assert.ok(notifications.includes(email));
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/login", headers, payload: { email, password: newPassword } })).statusCode, 200);
    await db.recoveryThrottle.deleteMany({ where: { key: tokenHash(email) } });

    for (let attempt = 0; attempt < 4; attempt++) {
      // Distinct IPs ensure the database account limit is exercised independently.
      const response = await app.inject({ method: "POST", url: "/api/auth/forgot-password", headers, remoteAddress: `192.0.2.${attempt + 1}`, payload: { email } });

      assert.equal(response.statusCode, 202);

      if (attempt < 3) {
        assert.equal(await db.recoveryEmail.count({ where: { userId, kind: "reset" } }), 1);
        await db.recoveryEmail.deleteMany({ where: { userId, kind: "reset" } });
      } else {
        assert.equal(await db.recoveryEmail.count({ where: { userId, kind: "reset" } }), 0);
      }
    }
  } finally {
    await app.close();
    await administrator.query(`DROP SCHEMA "${schema}" CASCADE`);
    await administrator.end();
  }
});
