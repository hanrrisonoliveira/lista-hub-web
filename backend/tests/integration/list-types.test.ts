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
  const emails: string[] = [];

  for (let index = 0; index < accounts; index += 1) {
    const email = `${prefix}-${randomUUID()}@example.com`;
    const response = await app.inject({ method: "POST", url: "/api/auth/register", headers, payload: { email, name: "Teste", password: "senha segura de teste" } });

    emails.push(email);
    assert.equal(response.statusCode, 201, response.body);
    cookies.push(String(response.headers["set-cookie"]).split(";")[0]);
  }

  const call = (method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", url: string, payload?: object, account = 0) =>
    app.inject({ method, url, headers: { ...headers, cookie: cookies[account] }, ...(payload ? { payload } : {}) });

  return {
    app, db, call, emails,
    close: async () => {
      await db.user.deleteMany({ where: { email: { in: emails } } });
      await app.close();
      await db.$disconnect();
    },
  };
}

type Item = { id: string; name: string; category: string; brand?: string; alternativeBrand?: string; quantity: number; price: number; purchased?: boolean; purchasedQuantity?: number };

test("lista tem tipo MARKET por padrão, aceita SHOPPING e CHECKLIST e não muda de tipo", async () => {
  const { call, close } = await setup("types");

  try {
    const market = await call("POST", "/api/lists", { name: "Mercado" });
    const shopping = await call("POST", "/api/lists", { name: "Roupas", type: "SHOPPING" });
    const checklist = await call("POST", "/api/lists", { name: "Viagem", type: "CHECKLIST" });

    for (const response of [market, shopping, checklist]) assert.equal(response.statusCode, 201, response.body);
    assert.equal(market.json().list.type, "MARKET");
    assert.equal(shopping.json().list.type, "SHOPPING");
    assert.equal(checklist.json().list.type, "CHECKLIST");
    assert.equal((await call("POST", "/api/lists", { name: "Explícita", type: "MARKET" })).json().list.type, "MARKET");
    assert.equal((await call("POST", "/api/lists", { name: "Inválida", type: "OUTRO" })).statusCode, 400);
    assert.equal((await call("POST", "/api/lists", { name: "Minúscula", type: "market" })).statusCode, 400);

    const fetched = await call("GET", `/api/lists/${checklist.json().list.id}`);

    assert.equal(fetched.json().list.type, "CHECKLIST");
    const listed = (await call("GET", "/api/lists")).json().lists as { name: string; type: string }[];

    assert.equal(listed.find((list) => list.name === "Roupas")?.type, "SHOPPING");
    assert.equal(listed.find((list) => list.name === "Mercado")?.type, "MARKET");
    assert.ok(listed.every((list) => typeof list.type === "string"));

    const completed = await call("POST", `/api/lists/${shopping.json().list.id}/complete`);

    assert.equal(completed.json().list.type, "SHOPPING");
    const renamed = await call("PATCH", `/api/lists/${checklist.json().list.id}`, { name: "Viagem 2" });

    assert.equal(renamed.statusCode, 200, renamed.body);
    assert.equal(renamed.json().list.type, "CHECKLIST");
    assert.equal((await call("PATCH", `/api/lists/${checklist.json().list.id}`, { type: "MARKET" })).statusCode, 400);
    assert.equal((await call("PATCH", `/api/lists/${checklist.json().list.id}`, { name: "Outro", type: "CHECKLIST" })).statusCode, 400);
    assert.equal((await call("GET", `/api/lists/${checklist.json().list.id}`)).json().list.type, "CHECKLIST");
  } finally {
    await close();
  }
});

test("quantidade e preço são obrigatórios em MARKET e SHOPPING, mas ignorados em CHECKLIST", async () => {
  const { call, close } = await setup("item-rules");

  try {
    for (const type of [undefined, "MARKET", "SHOPPING"]) {
      const base = type ? { type } : {};
      const list = (await call("POST", "/api/lists", { name: `Lista ${type ?? "padrão"}`, ...base })).json().list;
      const noQuantity = await call("POST", `/api/lists/${list.id}/items`, { name: "Sem quantidade", price: 1 });
      const noPrice = await call("POST", `/api/lists/${list.id}/items`, { name: "Sem preço", quantity: 1 });
      const nameOnly = await call("POST", `/api/lists/${list.id}/items`, { name: "Só nome" });

      for (const response of [noQuantity, noPrice, nameOnly]) {
        assert.equal(response.statusCode, 400, response.body);
        assert.equal(response.json().error?.code ?? response.json().code, "VALIDATION_ERROR");
      }

      const onCreate = await call("POST", "/api/lists", { name: `Criação ${type ?? "padrão"}`, ...base, items: [{ name: "Sem preço", quantity: 1 }] });

      assert.equal(onCreate.statusCode, 400, onCreate.body);
      assert.equal(onCreate.json().error?.code ?? onCreate.json().code, "VALIDATION_ERROR");
      assert.equal((await call("POST", `/api/lists/${list.id}/items`, { name: "Completo", quantity: 2, price: 3.5 })).statusCode, 201);
      assert.equal((await call("GET", `/api/lists/${list.id}`)).json().list.items.length, 1);
    }

    const created = await call("POST", "/api/lists", {
      name: "Checklist", type: "CHECKLIST", budget: 150,
      items: [{ name: "Passaporte", category: "Documentos", brand: "Marca", alternativeBrand: "Outra", quantity: 5, price: 99 }, { name: "Carregador" }],
    });

    assert.equal(created.statusCode, 201, created.body);
    const checklist = created.json().list;

    assert.equal(checklist.budget, 0);

    for (const item of checklist.items as Item[]) {
      assert.equal(item.quantity, 1);
      assert.equal(item.price, 0);
      assert.equal("brand" in item, false);
      assert.equal("alternativeBrand" in item, false);
      assert.equal(item.purchased, false);
      assert.equal(item.purchasedQuantity, 0);
    }

    assert.equal(checklist.items[0].category, "Documentos");
    const added = await call("POST", `/api/lists/${checklist.id}/items`, { name: "Remédios", quantity: 7, price: 12, brand: "X" });

    assert.equal(added.statusCode, 201, added.body);
    const medicine = added.json().list.items.find((item: Item) => item.name === "Remédios");

    assert.deepEqual([medicine.quantity, medicine.price, "brand" in medicine], [1, 0, false]);

    const edited = await call("PATCH", `/api/lists/${checklist.id}/items/${medicine.id}`, { quantity: 9, price: 5, brand: "Y" });

    assert.equal(edited.statusCode, 200, edited.body);
    const afterEdit = edited.json().list.items.find((item: Item) => item.id === medicine.id);

    assert.deepEqual([afterEdit.quantity, afterEdit.price, "brand" in afterEdit], [1, 0, false]);

    const done = await call("PATCH", `/api/lists/${checklist.id}/items/${medicine.id}`, { purchased: true });
    const doneItem = done.json().list.items.find((item: Item) => item.id === medicine.id);

    assert.equal(doneItem.purchased, true);
    assert.equal(doneItem.purchasedQuantity, 1);

    const undone = await call("PATCH", `/api/lists/${checklist.id}/items/${medicine.id}`, { purchased: false });

    assert.equal(undone.json().list.items.find((item: Item) => item.id === medicine.id).purchased, false);

    const other = checklist.items[1] as Item;
    const byQuantity = await call("PATCH", `/api/lists/${checklist.id}/items/${other.id}`, { purchasedQuantity: 3 });

    assert.equal(byQuantity.statusCode, 200, byQuantity.body);
    assert.equal(byQuantity.json().list.items.find((item: Item) => item.id === other.id).purchased, true);
    assert.equal((await call("GET", `/api/lists/${checklist.id}`)).json().list.type, "CHECKLIST");
  } finally {
    await close();
  }
});

test("sugestões são filtradas por tipo e rejeitam tipo inválido", async () => {
  const { call, close } = await setup("suggestions-type", 2);

  try {
    await call("POST", "/api/lists", { name: "Mercado", items: [{ name: "Arroz", quantity: 1, price: 5 }] });
    await call("POST", "/api/lists", { name: "Roupas", type: "SHOPPING", items: [{ name: "Camisa", quantity: 1, price: 50 }] });
    await call("POST", "/api/lists", { name: "Viagem", type: "CHECKLIST", items: [{ name: "Passaporte" }] });
    await call("POST", "/api/lists", { name: "Outra conta", type: "SHOPPING", items: [{ name: "Calça", quantity: 1, price: 80 }] }, 1);

    const names = async (query: string, account = 0) => {
      const response = await call("GET", `/api/suggestions${query}`, undefined, account);

      assert.equal(response.statusCode, 200, response.body);

      return response.json().suggestions.map((item: { name: string }) => item.name);
    };

    assert.deepEqual(await names(""), ["Arroz"]);
    assert.deepEqual(await names("?type=MARKET"), ["Arroz"]);
    assert.deepEqual(await names("?type=SHOPPING"), ["Camisa"]);
    assert.deepEqual(await names("?type=CHECKLIST"), ["Passaporte"]);
    assert.deepEqual(await names("?type=SHOPPING", 1), ["Calça"]);
    assert.deepEqual(await names("?type=CHECKLIST", 1), []);
    assert.equal((await call("GET", "/api/suggestions?type=OUTRO")).statusCode, 400);
    assert.equal((await call("GET", "/api/suggestions?type=shopping")).statusCode, 400);
  } finally {
    await close();
  }
});

test("categorias de produtos são separadas por tipo, com Sem categoria em todos", async () => {
  const { call, db, close } = await setup("categories-type", 2);

  try {
    const categories = async (type: string, account = 0) => (await call("GET", `/api/categories${type}`, undefined, account)).json().categories;

    for (const type of ["", "?type=MARKET", "?type=SHOPPING", "?type=CHECKLIST"]) assert.deepEqual(await categories(type), ["Sem categoria"]);
    assert.equal((await call("POST", "/api/categories?type=SHOPPING", { name: "Roupas" })).statusCode, 201);
    assert.equal((await call("POST", "/api/categories?type=CHECKLIST", { name: "Documentos" })).statusCode, 201);
    assert.equal((await call("POST", "/api/categories", { name: "Roupas" })).statusCode, 201);
    assert.equal((await call("POST", "/api/categories", { name: "Padaria" })).statusCode, 201);
    assert.deepEqual(await categories(""), ["Padaria", "Roupas", "Sem categoria"]);
    assert.deepEqual(await categories("?type=SHOPPING"), ["Roupas", "Sem categoria"]);
    assert.deepEqual(await categories("?type=CHECKLIST"), ["Documentos", "Sem categoria"]);
    assert.deepEqual(await categories("?type=SHOPPING", 1), ["Sem categoria"]);
    assert.equal((await call("GET", "/api/categories?type=OUTRO")).statusCode, 400);
    assert.equal((await call("POST", "/api/categories?type=OUTRO", { name: "X" })).statusCode, 400);

    const marketList = (await call("POST", "/api/lists", { name: "Mercado", items: [{ name: "Camiseta do mercado", category: "Roupas", quantity: 1, price: 1 }] })).json().list;
    const shoppingList = (await call("POST", "/api/lists", { name: "Compras", type: "SHOPPING", items: [{ name: "Camisa", category: "Roupas", quantity: 1, price: 40 }] })).json().list;
    const finished = (await call("POST", "/api/lists", { name: "Antiga", type: "SHOPPING", items: [{ name: "Meia", category: "Roupas", quantity: 1, price: 10 }] })).json().list;

    await call("POST", `/api/lists/${finished.id}/complete`);
    const marketTemplate = await call("POST", "/api/templates", { name: "Mercado fixo", items: [{ name: "Sabão", category: "Roupas", quantity: 1, price: 5 }] });
    const shoppingTemplate = await call("POST", "/api/templates", { name: "Guarda-roupa", type: "SHOPPING", items: [{ name: "Jaqueta", category: "Roupas", quantity: 1, price: 150 }] });

    assert.equal(marketTemplate.statusCode, 201, marketTemplate.body);
    assert.equal(shoppingTemplate.statusCode, 201, shoppingTemplate.body);

    const renamed = await call("PATCH", "/api/categories/Roupas?type=SHOPPING", { name: "Vestuário" });

    assert.equal(renamed.statusCode, 200, renamed.body);
    assert.deepEqual(renamed.json().categories, ["Sem categoria", "Vestuário"]);
    assert.deepEqual(await categories(""), ["Padaria", "Roupas", "Sem categoria"]);

    const categoryOf = async (listId: string) => (await call("GET", `/api/lists/${listId}`)).json().list.items[0].category;

    assert.equal(await categoryOf(shoppingList.id), "Vestuário");
    assert.equal(await categoryOf(marketList.id), "Roupas");
    assert.equal(await categoryOf(finished.id), "Roupas");

    const templates = (await call("GET", "/api/templates")).json().templates as { id: string; items: Item[] }[];

    assert.equal(templates.find((template) => template.id === marketTemplate.json().template.id)?.items[0].category, "Roupas");
    assert.equal(templates.find((template) => template.id === shoppingTemplate.json().template.id)?.items[0].category, "Vestuário");

    assert.equal((await call("PUT", "/api/categories/order?type=SHOPPING", { names: ["Vestuário", "Sem categoria"] })).statusCode, 200);
    assert.deepEqual(await categories("?type=SHOPPING"), ["Vestuário", "Sem categoria"]);
    assert.deepEqual(await categories(""), ["Padaria", "Roupas", "Sem categoria"]);
    assert.equal((await call("PUT", "/api/categories/order?type=SHOPPING", { names: ["Padaria"] })).statusCode, 404);
    assert.equal((await call("PATCH", "/api/categories/Padaria?type=SHOPPING", { name: "Pães" })).statusCode, 404);

    const removed = await call("DELETE", "/api/categories/Vestu%C3%A1rio?type=SHOPPING");

    assert.equal(removed.statusCode, 200, removed.body);
    assert.deepEqual(removed.json().categories, ["Sem categoria"]);
    assert.equal(await categoryOf(shoppingList.id), "Sem categoria");
    assert.equal(await categoryOf(marketList.id), "Roupas");
    assert.equal(await categoryOf(finished.id), "Roupas");
    assert.equal((await call("GET", "/api/templates")).json().templates.find((template: { id: string }) => template.id === shoppingTemplate.json().template.id).items[0].category, "Sem categoria");
    assert.deepEqual(await categories(""), ["Padaria", "Roupas", "Sem categoria"]);
    assert.deepEqual(await categories("?type=CHECKLIST"), ["Documentos", "Sem categoria"]);

    // Marcas continuam compartilhadas entre os tipos.
    await call("POST", "/api/brands", { name: "Marca Única" });
    assert.deepEqual((await call("GET", "/api/brands")).json().brands, ["Marca Única"]);
    assert.deepEqual((await call("GET", "/api/brands?type=SHOPPING")).json().brands, ["Marca Única"]);

    // A cota de categorias soma todos os tipos: com o limite atingido em MARKET, outro tipo também recusa.
    const userId = (await db.shoppingList.findUniqueOrThrow({ where: { id: marketList.id } })).userId;

    await db.category.createMany({ data: Array.from({ length: 200 }, (_, index) => ({ userId, name: `Cota ${index}`, key: `cota ${index}` })) });
    const exceeded = await call("POST", "/api/categories?type=CHECKLIST", { name: "Uma a mais" });

    assert.equal(exceeded.statusCode, 409, exceeded.body);
    assert.equal(exceeded.json().error?.code ?? exceeded.json().code, "QUOTA_EXCEEDED");
  } finally {
    await close();
  }
});

test("itens criados junto com a lista mantêm a ordem de envio", async () => {
  const { call, close } = await setup("item-order");

  try {
    const names = Array.from({ length: 30 }, (_, index) => `Passo ${index + 1}`);
    const created = await call("POST", "/api/lists", { name: "Mudança", type: "CHECKLIST", items: names.map((name) => ({ name })) });

    assert.equal(created.statusCode, 201, created.body);
    assert.deepEqual(created.json().list.items.map((item: { name: string }) => item.name), names);
  } finally {
    await close();
  }
});

test("modelos: criar, listar por ordem de criação, substituir, excluir e isolar por conta", async () => {
  const { call, close } = await setup("templates", 2);

  try {
    assert.deepEqual((await call("GET", "/api/templates")).json().templates, []);

    const first = await call("POST", "/api/templates", { name: "Mensal", items: [{ name: "Arroz", quantity: 2, price: 10 }] });

    assert.equal(first.statusCode, 201, first.body);
    assert.equal(first.json().template.type, "MARKET");
    const second = await call("POST", "/api/templates", { name: "Roupas", type: "SHOPPING" });

    assert.equal(second.statusCode, 201, second.body);
    assert.deepEqual([second.json().template.type, second.json().template.items], ["SHOPPING", []]);
    const third = await call("POST", "/api/templates", { name: "Viagem", type: "CHECKLIST", items: [{ name: "Passaporte", quantity: 4, price: 9, brand: "X" }] });

    assert.equal(third.statusCode, 201, third.body);
    const [passport] = third.json().template.items as Item[];

    assert.deepEqual([passport.quantity, passport.price, "brand" in passport], [1, 0, false]);
    assert.equal((await call("POST", "/api/templates", { name: "Inválido", type: "OUTRO" })).statusCode, 400);
    assert.equal((await call("POST", "/api/templates", { type: "MARKET" })).statusCode, 400);
    assert.equal((await call("POST", "/api/templates", { name: "Sem preço", items: [{ name: "Leite", quantity: 1 }] })).statusCode, 400);
    assert.equal((await call("POST", "/api/templates", { name: "Sem quantidade", type: "SHOPPING", items: [{ name: "Leite", price: 1 }] })).statusCode, 400);
    assert.equal((await call("POST", "/api/templates", { name: "Muitos", type: "CHECKLIST", items: Array.from({ length: 501 }, (_, index) => ({ name: `Item ${index}` })) })).statusCode, 400);

    const listed = (await call("GET", "/api/templates")).json().templates as { id: string; name: string; type: string; items: Item[] }[];

    assert.deepEqual(listed.map((template) => [template.name, template.type]), [["Mensal", "MARKET"], ["Roupas", "SHOPPING"], ["Viagem", "CHECKLIST"]]);
    assert.deepEqual(listed[0].items.map((item) => [item.name, item.quantity, item.price]), [["Arroz", 2, 10]]);

    const id = first.json().template.id as string;
    const kept = listed[0].items[0].id;
    const replaced = await call("PUT", `/api/templates/${id}`, { name: "Mensal 2", items: [{ id: kept, name: "Arroz integral", quantity: 3, price: 12 }, { name: "Feijão", quantity: 1, price: 8 }] });

    assert.equal(replaced.statusCode, 200, replaced.body);
    assert.equal(replaced.json().template.id, id);
    assert.equal(replaced.json().template.type, "MARKET");
    assert.equal(replaced.json().template.items[0].id, kept);
    assert.deepEqual(replaced.json().template.items.map((item: Item) => item.name), ["Arroz integral", "Feijão"]);
    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Mensal 2", type: "SHOPPING", items: [] })).statusCode, 400);
    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Mensal 2" })).statusCode, 400);
    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Mensal 2", items: [{ name: "Sem preço", quantity: 1 }] })).statusCode, 400);
    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Duplicado", items: [{ id: kept, name: "A", quantity: 1, price: 1 }, { id: kept, name: "B", quantity: 1, price: 1 }] })).statusCode, 400);
    assert.equal((await call("GET", "/api/templates")).json().templates[0].name, "Mensal 2");

    // Id de item que pertence a outro modelo não pode ser reaproveitado.
    const foreignItem = third.json().template.items[0].id as string;

    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Roubo", items: [{ id: foreignItem, name: "Arroz", quantity: 1, price: 1 }] })).statusCode, 404);
    assert.equal((await call("POST", "/api/templates", { name: "Roubo", items: [{ id: foreignItem, name: "Arroz", quantity: 1, price: 1 }] })).statusCode, 404);
    assert.equal((await call("GET", "/api/templates")).json().templates[2].items[0].id, foreignItem);

    // Itens CHECKLIST também são normalizados ao substituir; o tipo continua o mesmo.
    const checklistId = third.json().template.id as string;
    const checklist = await call("PUT", `/api/templates/${checklistId}`, { name: "Viagem 2", items: [{ name: "Carregador", quantity: 6, price: 30, brand: "Y" }] });

    assert.equal(checklist.statusCode, 200, checklist.body);
    assert.deepEqual([checklist.json().template.type, checklist.json().template.items[0].quantity, checklist.json().template.items[0].price, "brand" in checklist.json().template.items[0]], ["CHECKLIST", 1, 0, false]);

    // Isolamento entre contas.
    assert.deepEqual((await call("GET", "/api/templates", undefined, 1)).json().templates, []);
    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Invasão", items: [] }, 1)).statusCode, 404);
    assert.equal((await call("DELETE", `/api/templates/${id}`, undefined, 1)).statusCode, 404);
    assert.equal((await call("PUT", `/api/templates/${randomUUID()}`, { name: "Nada", items: [] })).statusCode, 404);
    assert.equal((await call("DELETE", `/api/templates/${randomUUID()}`)).statusCode, 404);
    assert.equal((await call("POST", "/api/templates", { name: "Reaproveita", items: [{ id: kept, name: "Arroz", quantity: 1, price: 1 }] }, 1)).statusCode, 404);
    assert.equal((await call("GET", "/api/templates")).json().templates.length, 3);

    const removed = await call("DELETE", `/api/templates/${id}`);

    assert.equal(removed.statusCode, 204, removed.body);
    assert.deepEqual((await call("GET", "/api/templates")).json().templates.map((template: { name: string }) => template.name), ["Roupas", "Viagem 2"]);
    assert.equal((await call("DELETE", `/api/templates/${id}`)).statusCode, 404);
  } finally {
    await close();
  }
});

test("limite de 50 modelos por conta retorna 409 QUOTA_EXCEEDED sem afetar outra conta", async () => {
  const { call, db, close } = await setup("templates-quota", 2);

  try {
    const userId = (await db.shoppingList.findUniqueOrThrow({ where: { id: (await call("POST", "/api/lists", { name: "Âncora" })).json().list.id } })).userId;
    const start = Date.now() - 100_000;

    await db.monthlyTemplate.createMany({ data: Array.from({ length: 49 }, (_, index) => ({ userId, name: `Modelo ${index}`, createdAt: new Date(start + index) })) });
    const last = await call("POST", "/api/templates", { name: "Modelo 50", type: "CHECKLIST" });

    assert.equal(last.statusCode, 201, last.body);
    const exceeded = await call("POST", "/api/templates", { name: "Modelo 51" });

    assert.equal(exceeded.statusCode, 409, exceeded.body);
    assert.equal(exceeded.json().error?.code ?? exceeded.json().code, "QUOTA_EXCEEDED");
    assert.equal((await call("POST", "/api/templates", { name: "Modelo 51", type: "SHOPPING" })).statusCode, 409);
    assert.equal(await db.monthlyTemplate.count({ where: { userId } }), 50);
    assert.equal((await call("POST", "/api/templates", { name: "Outra conta" }, 1)).statusCode, 201);

    // Excluir libera espaço; substituir um modelo existente não conta como novo.
    const id = last.json().template.id as string;

    assert.equal((await call("PUT", `/api/templates/${id}`, { name: "Renomeado", items: [] })).statusCode, 200);
    assert.equal((await call("DELETE", `/api/templates/${id}`)).statusCode, 204);
    assert.equal((await call("POST", "/api/templates", { name: "Cabe de novo" })).statusCode, 201);
  } finally {
    await close();
  }
});

test("/api/monthly-template continua apontando para o modelo MARKET mais antigo da conta", async () => {
  const { call, close } = await setup("monthly-compat", 2);

  try {
    const empty = await call("GET", "/api/monthly-template");

    assert.equal(empty.statusCode, 200, empty.body);
    assert.equal("id" in empty.json().template, false);
    assert.deepEqual(empty.json().template.items, []);

    // Um modelo de outro tipo não conta como modelo mensal e PUT cria o MARKET.
    const shopping = (await call("POST", "/api/templates", { name: "Roupas", type: "SHOPPING", items: [{ name: "Camisa", quantity: 1, price: 40 }] })).json().template;
    const created = await call("PUT", "/api/monthly-template", { name: "Mensal", items: [{ name: "Arroz", quantity: 1, price: 20 }] });

    assert.equal(created.statusCode, 200, created.body);
    assert.equal(created.json().template.name, "Mensal");
    assert.equal(created.json().template.type, "MARKET");
    assert.notEqual(created.json().template.id, shopping.id);
    assert.deepEqual((await call("GET", "/api/monthly-template")).json().template.items.map((item: Item) => item.name), ["Arroz"]);

    // Um segundo modelo MARKET, mais novo, não muda o alvo.
    const newer = (await call("POST", "/api/templates", { name: "Mais novo", items: [{ name: "Feijão", quantity: 1, price: 8 }] })).json().template;
    const updated = await call("PUT", "/api/monthly-template", { name: "Mensal 2", items: [{ name: "Café", quantity: 1, price: 15 }] });

    assert.equal(updated.statusCode, 200, updated.body);
    assert.equal(updated.json().template.id, created.json().template.id);
    assert.equal((await call("GET", "/api/monthly-template")).json().template.name, "Mensal 2");

    const listed = (await call("GET", "/api/templates")).json().templates as { id: string; name: string; items: Item[] }[];

    assert.deepEqual(listed.map((template) => template.name), ["Roupas", "Mensal 2", "Mais novo"]);
    assert.deepEqual(listed.find((template) => template.id === newer.id)?.items.map((item) => item.name), ["Feijão"]);
    assert.equal((await call("PUT", "/api/monthly-template", { name: "Mensal", items: [{ name: "Sem preço", quantity: 1 }] })).statusCode, 400);

    // Outra conta continua isolada.
    const other = await call("GET", "/api/monthly-template", undefined, 1);

    assert.deepEqual(other.json().template.items, []);
    assert.equal("id" in other.json().template, false);
  } finally {
    await close();
  }
});
