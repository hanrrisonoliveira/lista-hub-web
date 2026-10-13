import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { loadConfig } from "../../src/config.mjs";

test("migration invalida sessões antigas, rollback preserva dados e permite reaplicação", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const client = new Client({ connectionString: config.databaseUrl });
  const schema = `security_${randomUUID().replaceAll("-", "")}`;
  const initial = await readFile(new URL("../../prisma/migrations/20261013000100_auth/migration.sql", import.meta.url), "utf8");
  const forward = await readFile(new URL("../../prisma/migrations/20261013000400_security/migration.sql", import.meta.url), "utf8");
  const rollback = (await readFile(new URL("../../prisma/rollbacks/20261013000400_security.sql", import.meta.url), "utf8")).replace(/^(BEGIN|COMMIT);\r?$/gm, "");

  await client.connect();

  try {
    await client.query("BEGIN");
    // All DDL/data stay in an isolated schema and are rolled back even on failure.
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query(initial);
    const userId = randomUUID();

    await client.query('INSERT INTO "User" (id, name, email, "passwordHash", "updatedAt") VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)', [userId, "Teste", "migration@example.com", "test-only"]);
    await client.query('INSERT INTO "Session" (id, "tokenHash", "userId", "expiresAt") VALUES ($1, $2, $3, CURRENT_TIMESTAMP + INTERVAL \'1 day\')', [randomUUID(), "a".repeat(64), userId]);
    await client.query(forward);
    assert.equal((await client.query('SELECT "expiresAt" <= CURRENT_TIMESTAMP AS expired FROM "Session"')).rows[0].expired, true);
    await client.query(rollback);
    assert.equal((await client.query('SELECT count(*)::int AS count FROM "User"')).rows[0].count, 1);
    assert.equal((await client.query("SELECT count(*)::int AS count FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'Session' AND column_name = 'lastSeenAt'", [schema])).rows[0].count, 0);
    assert.equal((await client.query("SELECT to_regclass('\"LoginThrottle\"') AS throttle")).rows[0].throttle, null);
    await client.query(forward);
    assert.equal((await client.query('SELECT "lastSeenAt" IS NOT NULL AS tracked, "expiresAt" <= CURRENT_TIMESTAMP AS expired FROM "Session"')).rows[0].tracked, true);
    assert.equal((await client.query('SELECT "expiresAt" <= CURRENT_TIMESTAMP AS expired FROM "Session"')).rows[0].expired, true);
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});
