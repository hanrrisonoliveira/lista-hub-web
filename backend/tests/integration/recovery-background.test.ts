import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import type { RecoveryMailer } from "../../src/services/email.service.mjs";

test("sem worker, a recuperação envia o e-mail depois da resposta e o cron reprocessa falhas", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  // Isolate the queue from the running server and other integration suites.
  const schema = `recovery_bg_${randomUUID().replaceAll("-", "")}`;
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
  const deliveries: string[] = [];
  let fail = true;
  const mailer: RecoveryMailer = {
    sendReset: async (to, url) => {
      if (fail) throw new Error("SMTP indisponível");
      if (to === email) deliveries.push(url);
    },
    sendNotification: async () => {},
  };
  const background: Promise<unknown>[] = [];
  const cronSecret = "c".repeat(32);
  const app = await buildApp({ ...config, recoveryWorkerEnabled: false, cronSecret }, db, false, mailer, (task) => { background.push(task); });
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };

  try {
    const registration = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { name: "Teste", email, password: "senha original segura" } });

    assert.equal(registration.statusCode, 201, registration.body);
    const forgot = await app.inject({ method: "POST", url: "/api/auth/forgot-password", headers, payload: { email } });

    assert.equal(forgot.statusCode, 202, forgot.body);
    assert.equal(background.length, 1);
    await Promise.all(background);
    // The first delivery failed: the job stays queued for the cron.
    assert.equal(deliveries.length, 0);
    assert.equal(await db.recoveryEmail.count(), 1);
    fail = false;
    await db.recoveryEmail.updateMany({ data: { nextAttemptAt: new Date(0) } });
    const cron = await app.inject({ method: "GET", url: "/api/internal/recovery-emails", headers: { authorization: `Bearer ${cronSecret}` } });

    assert.equal(cron.statusCode, 200, cron.body);
    assert.equal(deliveries.length, 1);
    assert.match(deliveries[0], /\/redefinir-senha#token=/);
    assert.equal(await db.recoveryEmail.count(), 0);
  } finally {
    await app.close();
    await administrator.query(`DROP SCHEMA "${schema}" CASCADE`);
    await administrator.end();
  }
});
