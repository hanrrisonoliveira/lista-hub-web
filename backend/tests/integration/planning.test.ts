import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

test("categorias, marcas e modelo mensal persistem por conta e atualizam vínculos atomicamente", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp(config, db, false);
  const emails = [0, 1].map(() => `planning-${randomUUID()}@example.com`);
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };

  try {
    const cookies: string[] = [];

    for (const email of emails) {
      const response = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { email, name: "Teste", password: "senha segura de teste" } });

      assert.equal(response.statusCode, 201, response.body);
      cookies.push(String(response.headers["set-cookie"]).split(";")[0]);
    }

    const own = { ...headers, cookie: cookies[0] };
    const other = { ...headers, cookie: cookies[1] };
    const call = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: object, foreign = false) => app.inject({ method, url, headers: foreign ? other : own, ...(payload ? { payload } : {}) });

    for (const url of ["/api/categories", "/api/brands", "/api/monthly-template"])
      assert.equal((await app.inject({ method: "GET", url })).statusCode, 401);
    assert.deepEqual((await call("GET", "/api/categories")).json().categories, ["Sem categoria"]);
    assert.equal(await db.category.count({ where: { user: { email: emails[0] } } }), 1);
    assert.deepEqual((await call("GET", "/api/monthly-template")).json().template, { name: "Produtos do mês", items: [] });
    assert.equal((await call("POST", "/api/categories", { name: "  Minha   categoria " })).statusCode, 201);
    assert.equal((await call("POST", "/api/brands", { name: "Marca A" })).statusCode, 201);
    assert.equal((await call("POST", "/api/brands", { name: "marca a" })).json().brands.length, 1);
    assert.equal((await call("POST", "/api/brands", { name: " " })).statusCode, 400);
    assert.equal((await call("DELETE", `/api/categories/${encodeURIComponent("Sem categoria")}`)).statusCode, 400);
    assert.equal((await call("DELETE", "/api/brands/Marca%20A", undefined, true)).statusCode, 404);
    assert.deepEqual((await call("GET", "/api/brands", undefined, true)).json().brands, []);

    const product = { name: "Arroz", category: "Minha categoria", brand: "Marca A", alternativeBrand: "Marca B", quantity: 2, price: 18.9 };
    const listResponse = await call("POST", "/api/lists", { name: "Compras", items: [product] });

    assert.equal(listResponse.statusCode, 201, listResponse.body);
    const listId = listResponse.json().list.id;
    const saved = await call("PUT", "/api/monthly-template", { name: "Meu modelo", items: [product] });

    assert.equal(saved.statusCode, 200, saved.body);
    const item = saved.json().template.items[0];

    assert.equal(item.price, 18.9);
    assert.equal(item.purchased, undefined);
    assert.deepEqual((await call("GET", "/api/monthly-template", undefined, true)).json().template.items, []);
    assert.equal((await call("PUT", "/api/monthly-template", { name: "Intruso", items: [item] }, true)).statusCode, 404);
    assert.equal((await call("GET", "/api/monthly-template", undefined, true)).json().template.name, "Produtos do mês");

    for (const invalid of [
      { ...product, price: 1.001 }, { ...product, quantity: 0 }, { ...product, name: " " }, { ...product, purchased: true },
    ]) assert.equal((await call("PUT", "/api/monthly-template", { name: "Inválido", items: [invalid] })).statusCode, 400);
    assert.equal((await call("PUT", "/api/monthly-template", { name: "Inválido", items: [item, item] })).statusCode, 400);
    assert.equal((await call("PUT", "/api/monthly-template", { name: "Inválido", items: Array.from({ length: 501 }, () => product) })).statusCode, 400);
    assert.equal((await call("GET", "/api/monthly-template")).json().template.name, "Meu modelo");
    assert.equal((await app.inject({ method: "PUT", url: "/api/monthly-template", headers: { cookie: cookies[0] }, payload: { name: "Sem CSRF", items: [] } })).statusCode, 403);

    // A legacy category already stored by an older version remains available.
    const user = await db.user.findUniqueOrThrow({ where: { email: emails[0] } });

    await db.category.create({ data: { userId: user.id, name: "Mercearia", key: "mercearia" } });
    assert.equal((await call("PATCH", "/api/categories/Minha%20categoria", { name: "Mercearia" })).statusCode, 409);
    assert.equal((await call("PATCH", "/api/categories/Minha%20categoria", { name: "Alimentos" })).statusCode, 200);
    assert.equal((await call("PATCH", "/api/brands/Marca%20A", { name: "Marca C" })).statusCode, 200);
    let currentList = (await call("GET", `/api/lists/${listId}`)).json().list;
    let currentTemplate = (await call("GET", "/api/monthly-template")).json().template;

    assert.equal(currentList.items[0].category, "Alimentos");
    assert.equal(currentTemplate.items[0].category, "Alimentos");
    assert.equal(currentList.items[0].brand, "Marca C");
    assert.equal(currentTemplate.items[0].brand, "Marca C");
    assert.equal((await call("DELETE", "/api/categories/Alimentos")).statusCode, 200);
    assert.equal((await call("DELETE", "/api/brands/Marca%20B")).statusCode, 200);
    currentList = (await call("GET", `/api/lists/${listId}`)).json().list;
    currentTemplate = (await call("GET", "/api/monthly-template")).json().template;

    assert.equal(currentList.items[0].category, "Sem categoria");
    assert.equal(currentTemplate.items[0].category, "Sem categoria");
    assert.equal(currentList.items[0].alternativeBrand, undefined);
    assert.equal(currentTemplate.items[0].alternativeBrand, undefined);
    const login = await app.inject({ method: "POST", url: "/api/auth/login", headers, payload: { email: emails[0], password: "senha segura de teste" } });
    const read = await app.inject({ method: "GET", url: "/api/monthly-template", headers: { cookie: String(login.headers["set-cookie"]).split(";")[0] } });

    assert.equal(login.statusCode, 200, login.body);
    const catalog = await app.inject({ method: "GET", url: "/api/categories", headers: { cookie: String(login.headers["set-cookie"]).split(";")[0] } });

    assert.deepEqual(catalog.json().categories, ["Mercearia", "Sem categoria"]);
    assert.deepEqual(read.json().template, currentTemplate);
    assert.equal((await call("PUT", "/api/monthly-template", { name: "Limpo", items: [] })).statusCode, 200);
    assert.deepEqual((await call("GET", "/api/monthly-template")).json().template.items, []);
    assert.ok((await call("GET", "/api/brands")).json().brands.includes("Marca C"));
  } finally {
    await db.user.deleteMany({ where: { email: { in: emails } } });
    await app.close();
  }
});
