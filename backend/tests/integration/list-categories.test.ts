import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";
import { maxListCategories } from "../../src/services/list-categories.service.mjs";

test("categorias de listas persistem sem listas, registram nomes livres e preservam produtos e histórico", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp(config, db, false);
  const emails = [0, 1].map(() => `list-categories-${randomUUID()}@example.com`);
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
    const other = { ...writeHeaders, cookie: cookies[1] };
    const call = (method: "GET" | "POST" | "PATCH" | "DELETE", url: string, payload?: object) =>
      app.inject({ method, url, headers, ...(payload ? { payload } : {}) });
    const categoryUrl = (name: string) => `/api/list-categories/${encodeURIComponent(name)}`;
    const user = await db.user.findUniqueOrThrow({ where: { email: emails[0] } });

    assert.equal((await app.inject({ method: "GET", url: "/api/list-categories" })).statusCode, 401);
    assert.deepEqual((await call("GET", "/api/list-categories")).json().listCategories, ["Sem categoria"]);
    const created = await call("POST", "/api/list-categories", { name: "  Material   escolar " });

    assert.equal(created.statusCode, 201, created.body);
    assert.ok(created.json().listCategories.includes("Material escolar"));
    assert.equal(await db.shoppingList.count({ where: { userId: user.id } }), 0);
    await call("POST", "/api/list-categories", { name: "material escolar" });
    assert.equal(await db.listCategory.count({ where: { userId: user.id } }), 1);
    for (const name of ["", " ", "x".repeat(81)])
      assert.equal((await call("POST", "/api/list-categories", { name })).statusCode, 400);

    for (const method of ["PATCH", "DELETE"] as const) {
      const payload = method === "PATCH" ? { name: "Outra" } : undefined;

      assert.equal((await app.inject({ method, url: categoryUrl("Material escolar"), headers: other, ...(payload ? { payload } : {}) })).statusCode, 404);
      assert.equal((await call(method, categoryUrl("Sem categoria"), payload)).statusCode, 400);
    }

    assert.equal((await app.inject({ method: "POST", url: "/api/list-categories", headers: { cookie: cookies[0] }, payload: { name: "Sem header" } })).statusCode, 403);
    assert.deepEqual((await app.inject({ method: "GET", url: "/api/list-categories", headers: other })).json().listCategories, ["Sem categoria"]);

    const listIds: string[] = [];

    for (const name of ["Ativa", "Finalizada", "Arquivada"]) {
      const response = await call("POST", "/api/lists", { name, category: "Mercado", items: [
        { name: "Café", category: "Mercearia", quantity: 2, price: 10 },
      ] });

      assert.equal(response.statusCode, 201, response.body);
      listIds.push(response.json().list.id);
    }

    await call("POST", `/api/lists/${listIds[1]}/complete`);
    await call("POST", `/api/lists/${listIds[2]}/complete`);
    await call("POST", `/api/lists/${listIds[2]}/archive`);
    assert.ok((await call("GET", "/api/list-categories")).json().listCategories.includes("Mercado"));
    assert.ok(!(await call("GET", "/api/categories")).json().categories.includes("Mercado"));
    const conflict = await call("PATCH", categoryUrl("Mercado"), { name: "Material escolar" });

    assert.equal(conflict.statusCode, 409);
    assert.equal((await call("PATCH", categoryUrl("Mercado"), { name: "Sem categoria" })).statusCode, 409);
    const renamed = await call("PATCH", categoryUrl("mercado"), { name: "Compras da casa" });

    assert.equal(renamed.statusCode, 200, renamed.body);
    assert.ok(!renamed.json().listCategories.includes("Mercado"));

    for (const [index, id] of listIds.entries()) {
      const list = (await call("GET", `/api/lists/${id}`)).json().list;

      assert.equal(list.category, index === 0 ? "Compras da casa" : "Mercado");
      assert.equal(list.items[0].category, "Mercearia");
    }

    assert.equal((await call("DELETE", categoryUrl("Compras da casa"))).statusCode, 200);
    assert.equal((await call("GET", `/api/lists/${listIds[0]}`)).json().list.category, "Sem categoria");
    const reopened = await call("POST", `/api/lists/${listIds[2]}/reopen`);

    assert.equal(reopened.statusCode, 200, reopened.body);
    assert.equal(reopened.json().list.category, "Mercado");
    assert.ok((await call("GET", "/api/list-categories")).json().listCategories.includes("Mercado"));
    const concurrent = await Promise.all([0, 1].map(() => call("POST", "/api/list-categories", { name: "Escola" })));

    assert.ok(concurrent.every((response) => response.statusCode === 201));
    assert.equal(await db.listCategory.count({ where: { userId: user.id, key: "escola" } }), 1);
    assert.equal((await call("DELETE", categoryUrl("Material escolar"))).statusCode, 200);
    assert.ok(!(await call("GET", "/api/list-categories")).json().listCategories.includes("Material escolar"));

    const count = await db.listCategory.count({ where: { userId: user.id } });

    await db.listCategory.createMany({ data: Array.from({ length: maxListCategories - count }, (_, index) =>
      ({ userId: user.id, name: `Categoria ${index}`, key: `categoria ${index}` })) });
    assert.equal((await call("POST", "/api/list-categories", { name: "Acima do limite" })).statusCode, 409);
    assert.equal((await call("POST", "/api/lists", { name: "Não criar", category: "Acima do limite" })).statusCode, 409);
    assert.equal(await db.shoppingList.count({ where: { userId: user.id } }), 3);
    assert.equal(await db.listCategory.count({ where: { userId: user.id } }), maxListCategories);
    assert.equal(await db.listCategory.count({ where: { userId: user.id, key: "acima do limite" } }), 0);
  } finally {
    await db.user.deleteMany({ where: { email: { in: emails } } });
    await app.close();
  }
});
