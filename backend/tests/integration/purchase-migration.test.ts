import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { Client } from "pg";
import { loadConfig } from "../../src/config.mjs";

test("migração preserva compras antigas e rejeita quantidades e estados inconsistentes", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const client = new Client({ connectionString: config.databaseUrl });
  const sql = await readFile(new URL("../../prisma/migrations/20261014000100_purchased_quantity/migration.sql", import.meta.url), "utf8");
  const schema = `purchase_${randomUUID().replaceAll("-", "")}`;

  await client.connect();

  try {
    await client.query("BEGIN");
    await client.query(`CREATE SCHEMA "${schema}"`);
    await client.query(`SET LOCAL search_path TO "${schema}"`);
    await client.query('CREATE TABLE "ShoppingItem" (id integer PRIMARY KEY, quantity integer NOT NULL, purchased boolean NOT NULL)');
    await client.query('INSERT INTO "ShoppingItem" VALUES (1, 2, true), (2, 3, false)');
    await client.query(sql);
    assert.deepEqual((await client.query('SELECT "purchasedQuantity" FROM "ShoppingItem" ORDER BY id')).rows, [{ purchasedQuantity: 2 }, { purchasedQuantity: 0 }]);

    for (const update of [
      'UPDATE "ShoppingItem" SET "purchasedQuantity" = -1 WHERE id = 2',
      'UPDATE "ShoppingItem" SET "purchasedQuantity" = 1000 WHERE id = 2',
      'UPDATE "ShoppingItem" SET "purchasedQuantity" = 1 WHERE id = 1',
    ]) {
      await client.query("SAVEPOINT invalid_purchase");
      await assert.rejects(client.query(update), /check constraint/);
      await client.query("ROLLBACK TO SAVEPOINT invalid_purchase");
    }
  } finally {
    await client.query("ROLLBACK");
    await client.end();
  }
});
