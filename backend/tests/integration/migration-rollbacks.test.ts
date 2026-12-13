import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { loadConfig } from "../../src/config.mjs";

const migrations = [
  ["20261013000100_auth", "User"],
  ["20261013000200_shopping_lists", "ShoppingList"],
  ["20261013000300_planning", "MonthlyTemplate"],
  ["20261013000400_security", "LoginThrottle"],
  ["20261013000500_password_recovery", "PasswordResetToken"],
  ["20261014000100_purchased_quantity", "purchasedQuantity"],
  ["20261014000200_request_rate_limit", "RequestThrottle"],
  ["20261016000100_list_lifecycle", "completedAt"],
  ["20261016000200_list_category", "category"],
  ["20261016000300_list_categories_catalog", "ListCategory"],
  ["20261212000100_item_note", "note"],
  ["20261212000200_category_position", "position"],
  ["20261213000100_list_types", "type"],
] as const;

test("todas as migrações permitem rollback e reaplicação; exportação recupera compras parciais e excedentes", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const client = new Client({ connectionString: config.databaseUrl });
  const directories = await readdir(new URL("../../prisma/migrations/", import.meta.url), { withFileTypes: true });

  assert.deepEqual(directories.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort(), migrations.map(([name]) => name));
  const schema = `rollback_${randomUUID().replaceAll("-", "")}`;
  const scripts = await Promise.all(migrations.map(async ([name, marker]) => ({
    name, marker,
    forward: await readFile(new URL(`../../prisma/migrations/${name}/migration.sql`, import.meta.url), "utf8"),
    rollback: (await readFile(new URL(`../../prisma/rollbacks/${name}.sql`, import.meta.url), "utf8")).replace(/^(BEGIN|COMMIT);\r?$/gm, ""),
  })));
  const user = randomUUID();
  const list = randomUUID();

  await client.connect();

  try {
    await client.query("BEGIN");
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    for (const script of scripts) await client.query(script.forward);
    await client.query('INSERT INTO "User" (id, name, email, "passwordHash", "updatedAt") VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)', [user, "Teste", "rollback@example.com", "test-only"]);
    await client.query('INSERT INTO "ShoppingList" (id, "userId", name, "updatedAt") VALUES ($1, $2, $3, CURRENT_TIMESTAMP)', [list, user, "Teste"]);
    for (const quantity of [1, 3])
      await client.query('INSERT INTO "ShoppingItem" (id, "listId", name, quantity, price, purchased, "purchasedQuantity") VALUES ($1, $2, $3, 2, 10, $4, $5)', [randomUUID(), list, "Arroz", quantity >= 2, quantity]);
    const exported = (await client.query('SELECT id, quantity, purchased, "purchasedQuantity" FROM "ShoppingItem" ORDER BY id')).rows;

    for (const script of [...scripts].reverse()) {
      await client.query(script.rollback);

      if (["purchasedQuantity", "completedAt", "category", "note", "position", "type"].includes(script.marker)) {
        const table = ["purchasedQuantity", "note"].includes(script.marker) ? "ShoppingItem" : script.marker === "position" ? "Category" : "ShoppingList";

        assert.equal((await client.query("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 AND column_name = $3", [schema, table, script.marker])).rows[0].n, 0);
        if (script.marker === "purchasedQuantity")
          assert.deepEqual((await client.query('SELECT id, quantity, purchased FROM "ShoppingItem" ORDER BY id')).rows, exported.map(({ purchasedQuantity: _quantity, ...item }) => item));
      } else {
        assert.equal((await client.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = $1 AND table_name = $2", [schema, script.marker])).rows[0].n, 0);
      }

      await client.query(script.forward);

      if (script.marker === "purchasedQuantity") {
        for (const item of exported)
          await client.query('UPDATE "ShoppingItem" SET "purchasedQuantity" = $1, purchased = $2 WHERE id = $3', [item.purchasedQuantity, item.purchased, item.id]);
        assert.deepEqual((await client.query('SELECT id, quantity, purchased, "purchasedQuantity" FROM "ShoppingItem" ORDER BY id')).rows, exported);
      }

      if (script.marker !== "User")
        assert.equal((await client.query('SELECT count(*)::int AS n FROM "User" WHERE id = $1', [user])).rows[0].n, 1);
      await client.query(script.rollback);
    }

    for (const script of scripts) await client.query(script.forward);
    assert.equal((await client.query('SELECT count(*)::int AS n FROM "ShoppingItem"')).rows[0].n, 0);
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});
