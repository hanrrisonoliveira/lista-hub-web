import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

test("reabertura respeita cotas de categorias e marcas sem alterar histórico quando recusada", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp({ ...config, accountLimits: { maxLists: 2, maxCategories: 2, maxBrands: 1 } }, db, false);
  const email = `reopen-${randomUUID()}@example.com`;
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };

  try {
    const registration = await app.inject({ method: "POST", url: "/api/auth/register", headers,
      payload: { email, name: "Teste", password: "senha segura de teste" } });

    assert.equal(registration.statusCode, 201, registration.body);
    const userId = registration.json().user.id;
    const own = { ...headers, cookie: String(registration.headers["set-cookie"]).split(";")[0] };
    const call = (method: "GET" | "POST" | "DELETE", url: string, payload?: object) =>
      app.inject({ method, url, headers: own, ...(payload ? { payload } : {}) });
    const creation = await call("POST", "/api/lists", { name: "Histórico", category: "Mercado",
      items: [{ name: "Arroz", category: "Antiga", brand: "Antiga", quantity: 2, price: 10 }] });

    assert.equal(creation.statusCode, 201, creation.body);
    const original = creation.json().list;
    const url = `/api/lists/${original.id}`;

    assert.equal((await call("POST", `${url}/complete`)).statusCode, 200);
    const archived = (await call("POST", `${url}/archive`)).json().list;

    for (const kind of ["categories", "brands"]) {
      assert.equal((await call("DELETE", `/api/${kind}/Antiga`)).statusCode, 200);
      assert.equal((await call("POST", `/api/${kind}`, { name: "Atual" })).statusCode, 201);
    }

    assert.equal((await call("DELETE", "/api/list-categories/Mercado")).statusCode, 200);

    for (const kind of ["categories", "brands"]) {
      const rejected = await call("POST", `${url}/reopen`);

      assert.equal(rejected.statusCode, 409, rejected.body);
      assert.equal(rejected.json().error.code, "QUOTA_EXCEEDED");
      assert.deepEqual((await call("GET", url)).json().list, archived);
      assert.equal(await db.category.count({ where: { userId, key: "antiga" } }), 0);
      assert.equal(await db.brand.count({ where: { userId, key: "antiga" } }), 0);
      assert.equal(await db.listCategory.count({ where: { userId, key: "mercado" } }), 0);
      assert.equal((await call("DELETE", `/api/${kind}/Atual`)).statusCode, 200);
    }

    const reopened = await call("POST", `${url}/reopen`);

    assert.equal(reopened.statusCode, 200, reopened.body);
    assert.deepEqual(reopened.json().list.items, original.items);
    assert.equal(reopened.json().list.completedAt, null);
    assert.equal(reopened.json().list.archivedAt, null);
    assert.equal(await db.category.count({ where: { userId, key: "antiga" } }), 1);
    assert.equal(await db.brand.count({ where: { userId, key: "antiga" } }), 1);
    assert.equal(await db.listCategory.count({ where: { userId, key: "mercado" } }), 1);
  } finally {
    await db.user.deleteMany({ where: { email } });
    await app.close();
  }
});
