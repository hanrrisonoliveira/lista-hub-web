import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { loadConfig } from "../../src/config.mjs";

test("migração finaliza somente listas antigas completas e exige finalização para arquivar", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const client = new Client({ connectionString: config.databaseUrl });
  const sql = await readFile(new URL("../../prisma/migrations/20261016000100_list_lifecycle/migration.sql", import.meta.url), "utf8");
  const schema = `lifecycle_${randomUUID().replaceAll("-", "")}`;

  await client.connect();

  try {
    await client.query("BEGIN");
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query('CREATE TABLE "ShoppingList" (id integer PRIMARY KEY, "updatedAt" TIMESTAMP(3) NOT NULL)');
    await client.query('CREATE TABLE "ShoppingItem" ("listId" integer NOT NULL, purchased boolean NOT NULL)');
    await client.query("INSERT INTO \"ShoppingList\" VALUES (1, '2026-10-15 12:00:00'), (2, '2026-10-15 12:00:00'), (3, '2026-10-15 12:00:00')");
    await client.query('INSERT INTO "ShoppingItem" VALUES (1, true), (1, true), (2, true), (2, false)');
    await client.query(sql);
    const rows = (await client.query('SELECT id, "completedAt" IS NOT NULL AS completed, "archivedAt" IS NOT NULL AS archived FROM "ShoppingList" ORDER BY id')).rows;

    assert.deepEqual(rows, [
      { id: 1, completed: true, archived: false },
      { id: 2, completed: false, archived: false },
      { id: 3, completed: false, archived: false },
    ]);
    assert.equal((await client.query('SELECT "completedAt" = "updatedAt" AS preserved FROM "ShoppingList" WHERE id = 1')).rows[0].preserved, true);
    await client.query('UPDATE "ShoppingList" SET "archivedAt" = CURRENT_TIMESTAMP WHERE id = 1');
    await client.query("SAVEPOINT invalid_archive");
    await assert.rejects(client.query('UPDATE "ShoppingList" SET "archivedAt" = CURRENT_TIMESTAMP WHERE id = 2'), /check constraint/);
    await client.query("ROLLBACK TO SAVEPOINT invalid_archive");
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});
