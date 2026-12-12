import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

async function setup(prefix: string, accounts = 1) {
  const config = loadConfig();

  if (config.nodeEnv === "production") throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp(config, db, false);
  const headers = { origin: config.webOrigin, "x-requested-with": "Listahub" };
  const cookies: string[] = [];

  for (let index = 0; index < accounts; index += 1) {
    const response = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { email: `${prefix}-${randomUUID()}@example.com`, name: "Teste", password: "senha segura de teste" } });

    assert.equal(response.statusCode, 201, response.body);
    cookies.push(String(response.headers["set-cookie"]).split(";")[0]);
  }

  const call = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: object, account = 0) =>
    app.inject({ method, url, headers: { ...headers, cookie: cookies[account] }, ...(payload ? { payload } : {}) });

  return { app, db, call, close: async () => { await app.close(); await db.$disconnect(); } };
}

test("detalhe do produto é salvo nas listas e no modelo, e texto vazio remove o detalhe", async () => {
  const { call, close } = await setup("note");

  try {
    const created = await call("POST", "/api/lists", { name: "Compras", items: [{ name: "Leite", note: "  integral ,  1 L ", quantity: 1, price: 5 }] });

    assert.equal(created.statusCode, 201, created.body);
    const list = created.json().list;

    assert.equal(list.items[0].note, "integral , 1 L");
    const added = await call("POST", `/api/lists/${list.id}/items`, { name: "Pão", note: "   ", quantity: 1, price: 1 });

    assert.equal(added.statusCode, 201, added.body);
    const bread = added.json().list.items.find((item: { name: string }) => item.name === "Pão");

    assert.equal("note" in bread, false);
    const milk = list.items[0];
    let updated = await call("PATCH", `/api/lists/${list.id}/items/${milk.id}`, { note: "desnatado" });

    assert.equal(updated.json().list.items.find((item: { id: string }) => item.id === milk.id).note, "desnatado");
    updated = await call("PATCH", `/api/lists/${list.id}/items/${milk.id}`, { note: null });
    assert.equal("note" in updated.json().list.items.find((item: { id: string }) => item.id === milk.id), false);
    assert.equal((await call("PATCH", `/api/lists/${list.id}/items/${milk.id}`, { note: "x".repeat(81) })).statusCode, 400);

    const template = await call("PUT", "/api/monthly-template", { name: "Modelo", items: [
      { name: "Café", note: "moído", quantity: 1, price: 20 },
      { name: "Açúcar", note: "", quantity: 1, price: 4 },
    ] });

    assert.equal(template.statusCode, 200, template.body);
    const [coffee, sugar] = template.json().template.items;

    assert.equal(coffee.note, "moído");
    assert.equal("note" in sugar, false);
    const fromTemplate = await call("POST", "/api/lists", { name: "Do modelo", items: template.json().template.items.map(({ id: _id, ...item }: { id: string }) => item) });

    assert.equal(fromTemplate.json().list.items.find((item: { name: string }) => item.name === "Café").note, "moído");
  } finally {
    await close();
  }
});

test("sugestões juntam produtos de todas as listas da conta, sem repetir nomes", async () => {
  const { call, db, close } = await setup("suggestions", 2);

  try {
    assert.equal((await call("GET", "/api/suggestions")).statusCode, 200);
    assert.deepEqual((await call("GET", "/api/suggestions")).json().suggestions, []);
    const first = (await call("POST", "/api/lists", { name: "Semana 1", items: [
      { name: "Arroz", category: "Mercearia", quantity: 1, price: 20 },
      { name: "Feijão", quantity: 1, price: 8 },
    ] })).json().list;

    await call("POST", `/api/lists/${first.id}/complete`);
    const second = (await call("POST", "/api/lists", { name: "Semana 2", items: [
      { name: "arroz", category: "Grãos", brand: "Marca A", note: "integral", quantity: 2, price: 22.5 },
    ] })).json().list;

    // Garante que o arroz da segunda lista é o uso mais recente.
    await db.shoppingItem.updateMany({ where: { listId: second.id }, data: { createdAt: new Date(Date.now() + 60_000) } });
    await call("POST", "/api/lists", { name: "Outra conta", items: [{ name: "Chocolate", quantity: 1, price: 9 }] }, 1);

    const response = await call("GET", "/api/suggestions");

    assert.equal(response.statusCode, 200, response.body);
    const suggestions = response.json().suggestions;

    assert.deepEqual(suggestions.map((item: { name: string; uses: number }) => [item.name, item.uses]), [["arroz", 2], ["Feijão", 1]]);
    assert.equal(suggestions[0].category, "Grãos");
    assert.equal(suggestions[0].brand, "Marca A");
    assert.equal(suggestions[0].note, "integral");
    assert.equal(suggestions[0].quantity, 2);
    assert.equal(suggestions[0].price, 22.5);
    assert.ok(!Number.isNaN(Date.parse(suggestions[0].lastUsedAt)));
    assert.equal("brand" in suggestions[1], false);
    assert.deepEqual((await call("GET", "/api/suggestions", undefined, 1)).json().suggestions.map((item: { name: string }) => item.name), ["Chocolate"]);
  } finally {
    await close();
  }
});

test("ordem das categorias no mercado é salva e mantida ao renomear", async () => {
  const { call, close } = await setup("category-order", 2);

  try {
    await call("POST", "/api/categories", { name: "Padaria" });
    await call("POST", "/api/categories", { name: "Limpeza" });
    await call("POST", "/api/lists", { name: "Compras", items: [{ name: "Maçã", category: "Hortifrúti", quantity: 1, price: 2 }] });
    assert.deepEqual((await call("GET", "/api/categories")).json().categories, ["Hortifrúti", "Limpeza", "Padaria", "Sem categoria"]);

    const ordered = await call("PUT", "/api/categories/order", { names: ["Padaria", "hortifrúti", "Sem categoria"] });

    assert.equal(ordered.statusCode, 200, ordered.body);
    assert.deepEqual(ordered.json().categories, ["Padaria", "Hortifrúti", "Sem categoria", "Limpeza"]);
    assert.equal((await call("PUT", "/api/categories/order", { names: ["Padaria", "padaria"] })).statusCode, 400);
    assert.equal((await call("PUT", "/api/categories/order", { names: ["Inexistente"] })).statusCode, 404);
    assert.equal((await call("PUT", "/api/categories/order", { names: ["Padaria"] }, 1)).statusCode, 404);

    assert.equal((await call("PATCH", `/api/categories/${encodeURIComponent("Hortifrúti")}`, { name: "Frutas e verduras" })).statusCode, 200);
    assert.deepEqual((await call("GET", "/api/categories")).json().categories, ["Padaria", "Frutas e verduras", "Sem categoria", "Limpeza"]);
    assert.equal((await call("DELETE", "/api/categories/Padaria")).statusCode, 200);
    assert.deepEqual((await call("GET", "/api/categories")).json().categories, ["Frutas e verduras", "Sem categoria", "Limpeza"]);

    assert.deepEqual((await call("PUT", "/api/categories/order", { names: [] })).json().categories, ["Frutas e verduras", "Limpeza", "Sem categoria"]);
  } finally {
    await close();
  }
});
