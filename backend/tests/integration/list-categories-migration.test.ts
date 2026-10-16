import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { loadConfig } from "../../src/config.mjs";

test("migração cria categorias de listas existentes por conta sem duplicatas nem alterações no histórico", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const client = new Client({ connectionString: config.databaseUrl });
  const sql = await readFile(new URL("../../prisma/migrations/20261016000300_list_categories_catalog/migration.sql", import.meta.url), "utf8");
  const schema = `list_catalog_${randomUUID().replaceAll("-", "")}`;
  const users = [randomUUID(), randomUUID()];

  await client.connect();

  try {
    await client.query("BEGIN");
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query('CREATE TABLE "User" (id UUID PRIMARY KEY)');
    await client.query('CREATE TABLE "ShoppingList" (id UUID PRIMARY KEY, "userId" UUID NOT NULL, category VARCHAR(80) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL)');
    await client.query('INSERT INTO "User" VALUES ($1), ($2)', users);

    for (const [index, category] of ["Mercado", "mercado", "Sem categoria", "Mercado"].entries())
      await client.query('INSERT INTO "ShoppingList" VALUES ($1, $2, $3, $4)', [randomUUID(), users[index === 3 ? 1 : 0], category, new Date(2026, 9, 16, index)]);

    await client.query(sql);
    const categories = (await client.query('SELECT "userId", name, key FROM "ListCategory" ORDER BY "userId"')).rows;

    assert.equal(categories.length, 2);
    for (const userId of users) assert.deepEqual(categories.find((row) => row.userId === userId), { userId, name: "Mercado", key: "mercado" });
    assert.equal((await client.query('SELECT count(*)::int AS count FROM "ShoppingList" WHERE category = $1', ["mercado"])).rows[0].count, 1);
    await client.query('DELETE FROM "User" WHERE id = $1', [users[0]]);
    assert.equal((await client.query('SELECT count(*)::int AS count FROM "ListCategory"')).rows[0].count, 1);
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});
