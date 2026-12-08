import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

test("finalização parcial, arquivo e reabertura preservam compras e isolamento", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp(config, db, false);
  const emails = [0, 1].map(() => `lifecycle-${randomUUID()}@example.com`);
  const writeHeaders = { origin: config.webOrigin, "x-requested-with": "Listahub" };

  try {
    const cookies: string[] = [];

    for (const email of emails) {
      const response = await app.inject({ method: "POST", url: "/api/auth/register", headers: writeHeaders,
        payload: { name: "Teste", email, password: "senha segura de teste" } });

      assert.equal(response.statusCode, 201, response.body);
      cookies.push(String(response.headers["set-cookie"]).split(";")[0]);
    }

    const headers = { ...writeHeaders, cookie: cookies[0] };
    const created = await app.inject({ method: "POST", url: "/api/lists", headers, payload: {
      name: "Compra parcial", category: "Mercado", items: [
        { name: "Arroz", category: "Histórico", brand: "Marca antiga", quantity: 3, price: 10, purchasedQuantity: 1 },
        { name: "Café", quantity: 1, price: 20, purchased: true },
      ],
    } });

    assert.equal(created.statusCode, 201, created.body);
    const original = created.json().list;
    const url = `/api/lists/${original.id}`;
    const itemUrl = `${url}/items/${original.items[0].id}`;
    const action = (name: string) => app.inject({ method: "POST", url: `${url}/${name}`, headers });

    assert.equal(original.completedAt, null);
    assert.equal(original.category, "Mercado");
    assert.equal(original.archivedAt, null);
    assert.equal((await action("archive")).statusCode, 409);

    for (const name of ["complete", "archive", "restore", "reopen"]) {
      assert.equal((await app.inject({ method: "POST", url: `${url}/${name}`, headers: writeHeaders })).statusCode, 401);
      assert.equal((await app.inject({ method: "POST", url: `${url}/${name}`,
        headers: { ...writeHeaders, cookie: cookies[1] } })).statusCode, 404);
      assert.equal((await app.inject({ method: "POST", url: `${url}/${name}`,
        headers: { cookie: cookies[0] } })).statusCode, 403);
    }

    const complete = await action("complete");

    assert.equal(complete.statusCode, 200, complete.body);
    assert.equal(complete.json().list.category, "Mercado");
    const completedAt = complete.json().list.completedAt;

    assert.ok(completedAt);
    assert.deepEqual(complete.json().list.items, original.items);
    assert.equal((await action("complete")).json().list.completedAt, completedAt);

    for (const [method, target, payload] of [
      ["PATCH", url, { name: "Alterada" }],
      ["PATCH", url, { budget: 100 }],
      ["PATCH", url, { category: "Escola" }],
      ["POST", `${url}/items`, { name: "Novo", quantity: 1, price: 10 }],
      ["PATCH", itemUrl, { purchased: true }],
      ["DELETE", itemUrl, undefined],
    ] as const) {
      const result = await app.inject({ method, url: target, headers, ...(payload ? { payload } : {}) });

      assert.equal(result.statusCode, 409, result.body);
      assert.equal(result.json().error.code, "LIST_CLOSED");
    }

    const archived = await action("archive");

    assert.equal(archived.statusCode, 200, archived.body);
    assert.equal(archived.json().list.category, "Mercado");
    const archivedAt = archived.json().list.archivedAt;

    assert.ok(archivedAt);
    assert.equal((await action("archive")).json().list.archivedAt, archivedAt);
    assert.equal((await action("complete")).statusCode, 409);
    const stored = await app.inject({ method: "GET", url, headers });

    assert.equal(stored.json().list.archivedAt, archivedAt);
    assert.deepEqual(stored.json().list.items, original.items);
    const all = await app.inject({ method: "GET", url: "/api/lists", headers });

    assert.equal(all.json().lists[0].archivedAt, archivedAt);
    // Closed lists are listed with totals only; GET /api/lists/:id loads the items.
    assert.equal(all.json().lists[0].itemsLoaded, false);
    assert.deepEqual(all.json().lists[0].items, []);
    assert.deepEqual(all.json().lists[0].summary, { itemCount: 2, purchasedCount: 1, plannedTotal: 50, spentTotal: 30 });
    assert.equal(stored.json().list.itemsLoaded, true);
    assert.deepEqual(stored.json().list.summary, all.json().lists[0].summary);

    for (const [kind, name] of [["categories", "Histórico"], ["brands", "Marca antiga"]]) {
      const renamed = await app.inject({ method: "PATCH", url: `/api/${kind}/${encodeURIComponent(name)}`,
        headers, payload: { name: `${name} novo` } });

      assert.equal(renamed.statusCode, 200, renamed.body);
      assert.ok(!renamed.json()[kind].includes(name));
    }

    assert.deepEqual((await app.inject({ method: "GET", url, headers })).json().list.items, original.items);
    const restored = await action("restore");

    assert.equal(restored.json().list.archivedAt, null);
    assert.equal(restored.json().list.completedAt, completedAt);
    assert.equal((await app.inject({ method: "PATCH", url: itemUrl, headers, payload: { purchased: true } })).statusCode, 409);
    await action("archive");
    const reopened = await action("reopen");

    assert.equal(reopened.json().list.archivedAt, null);
    assert.equal(reopened.json().list.completedAt, null);
    assert.deepEqual(reopened.json().list.items, original.items);
    assert.equal((await app.inject({ method: "PATCH", url: itemUrl, headers, payload: { purchased: true } })).statusCode, 200);

    // A fully purchased list still requires an explicit completion decision.
    assert.equal((await app.inject({ method: "GET", url, headers })).json().list.completedAt, null);
    const empty = await app.inject({ method: "POST", url: "/api/lists", headers, payload: { name: "Vazia" } });
    const emptyCompleted = await app.inject({ method: "POST", url: `/api/lists/${empty.json().list.id}/complete`, headers });

    assert.equal(emptyCompleted.statusCode, 200);
    assert.deepEqual(emptyCompleted.json().list.items, []);
    assert.equal((await app.inject({ method: "DELETE", url, headers })).statusCode, 204);
    assert.equal((await action("complete")).statusCode, 404);
  } finally {
    await db.user.deleteMany({ where: { email: { in: emails } } });
    await app.close();
  }
});
