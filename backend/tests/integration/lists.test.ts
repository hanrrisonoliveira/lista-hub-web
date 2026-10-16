import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { buildApp } from "../../src/build-app.mjs";
import { loadConfig } from "../../src/config.mjs";
import { createDatabase } from "../../src/database/client.mjs";

test("listas e itens persistem e respeitam proprietário, lista e validação", async () => {
  const config = loadConfig();

  if (config.nodeEnv === "production")
    throw new Error("Não execute testes em produção.");
  const db = createDatabase(config.databaseUrl);
  const app = await buildApp(config, db, false);
  const emails = [0, 1].map(() => `lists-${randomUUID()}@example.com`);
  const writeHeaders = {
    origin: config.webOrigin,
    "x-requested-with": "Listahub",
  };

  try {
    const cookies: string[] = [];

    for (const email of emails) {
      const response = await app.inject({
        method: "POST",
        url: "/api/auth/register",
        headers: writeHeaders,
        payload: { email, name: "Teste", password: "senha segura de teste" },
      });

      assert.equal(response.statusCode, 201, response.body);
      cookies.push(String(response.headers["set-cookie"]).split(";")[0]);
    }

    const headers = { ...writeHeaders, cookie: cookies[0] };
    const foreign = { ...writeHeaders, cookie: cookies[1] };

    assert.equal(
      (await app.inject({ method: "GET", url: "/api/lists" })).statusCode,
      401,
    );
    const item = {
      name: " Arroz ",
      category: "Mercearia",
      quantity: 2,
      price: 18.9,
      brand: "Marca A",
      alternativeBrand: "Marca B",
    };
    const created = await app.inject({
      method: "POST",
      url: "/api/lists",
      headers,
      payload: { name: " Compras ", category: "  Material   escolar  ", budget: 18.9, items: [item] },
    });

    assert.equal(created.statusCode, 201, created.body);
    assert.equal(created.headers["cache-control"], "no-store");
    const list = created.json().list;

    assert.equal(list.name, "Compras");
    assert.equal(list.category, "Material escolar");
    assert.equal(list.budget, 18.9);
    assert.equal(list.items[0].name, "Arroz");
    assert.equal(list.items[0].price, 18.9);
    assert.equal(list.items[0].purchased, false);
    assert.equal(created.json().list.userId, undefined);
    const url = `/api/lists/${list.id}`;
    const itemUrl = `${url}/items/${list.items[0].id}`;

    for (const [method, target, payload] of [
      ["GET", url, undefined],
      ["PATCH", url, { name: "Invadida" }],
      ["DELETE", url, undefined],
      ["POST", `${url}/items`, item],
      ["PATCH", itemUrl, { purchased: true }],
      ["DELETE", itemUrl, undefined],
    ] as const) {
      const response = await app.inject({
        method,
        url: target,
        headers: foreign,
        ...(payload ? { payload } : {}),
      });

      assert.equal(response.statusCode, 404, response.body);
    }

    assert.deepEqual(
      (
        await app.inject({ method: "GET", url: "/api/lists", headers: foreign })
      ).json().lists,
      [],
    );
    const another = await app.inject({
      method: "POST",
      url: "/api/lists",
      headers,
      payload: { name: "Outra", category: "" },
    });

    assert.equal(another.json().list.category, "Sem categoria");

    for (const category of ["x".repeat(81), null, 123]) {
      assert.equal((await app.inject({ method: "POST", url: "/api/lists", headers, payload: { name: "Inválida", category } })).statusCode, 400);
      assert.equal((await app.inject({ method: "PATCH", url, headers, payload: { category } })).statusCode, 400);
    }

    const categorized = await app.inject({ method: "PATCH", url, headers, payload: { category: " Mercado " } });

    assert.equal(categorized.statusCode, 200, categorized.body);
    assert.equal(categorized.json().list.category, "Mercado");
    assert.equal(categorized.json().list.items[0].category, "Mercearia");
    assert.equal((await db.shoppingList.findUniqueOrThrow({ where: { id: list.id } })).category, "Mercado");
    assert.equal((await app.inject({ method: "PATCH", url, headers: foreign, payload: { category: "Escola" } })).statusCode, 404);
    assert.equal((await app.inject({ method: "PATCH", url, headers, payload: { category: "   " } })).json().list.category, "Sem categoria");

    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/api/lists/${another.json().list.id}/items/${list.items[0].id}`,
          headers,
          payload: { purchased: true },
        })
      ).statusCode,
      404,
    );

    for (const payload of [
      { ...item, quantity: 0 },
      { ...item, quantity: 1.5 },
      { ...item, price: -1 },
      { ...item, price: 1.001 },
      { ...item, name: " " },
      { ...item, userId: randomUUID() },
    ]) {
      assert.equal(
        (
          await app.inject({
            method: "POST",
            url: `${url}/items`,
            headers,
            payload,
          })
        ).statusCode,
        400,
      );
    }

    assert.equal(
      (await app.inject({ method: "PATCH", url, headers, payload: {} }))
        .statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "GET",
          url: "/api/lists/not-a-uuid",
          headers,
        })
      ).statusCode,
      400,
    );
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: `${url}/items`,
          headers: { cookie: cookies[0] },
          payload: item,
        })
      ).statusCode,
      403,
    );
    const invalid = await app.inject({
      method: "POST",
      url: "/api/lists",
      headers,
      payload: { name: "Não criar", items: [{ ...item, name: " " }] },
    });

    assert.equal(invalid.statusCode, 400);
    assert.equal(
      (await app.inject({ method: "GET", url: "/api/lists", headers })).json()
        .lists.length,
      2,
    );
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url,
          headers,
          payload: { name: "Mensal", budget: 18.9 },
        })
      ).statusCode,
      200,
    );
    const added = await app.inject({
      method: "POST",
      url: `${url}/items`,
      headers,
      payload: { name: "Café", price: 9.99, quantity: 1 },
    });

    assert.equal(added.statusCode, 201, added.body);
    const patched = await app.inject({
      method: "PATCH",
      url: itemUrl,
      headers,
      payload: { purchased: true, quantity: 3, price: 18.9, brand: null },
    });

    assert.equal(patched.statusCode, 200, patched.body);
    const persisted = await db.shoppingList.findUniqueOrThrow({
      where: { id: list.id },
      include: { items: true },
    });

    assert.equal(Number(persisted.budget), 18.9);
    const stored = persisted.items.find(
      (entry) => entry.id === list.items[0].id,
    )!;

    assert.equal(stored.purchased, true);
    assert.equal(stored.purchasedQuantity, 3);
    assert.equal(Number(stored.price), 18.9);
    assert.equal(stored.brand, null);

    for (const [purchasedQuantity, purchased] of [[1, false], [3, true], [4, true], [0, false]] as const) {
      const response = await app.inject({
        method: "PATCH", url: itemUrl, headers, payload: { purchasedQuantity },
      });

      assert.equal(response.statusCode, 200, response.body);
      const product = response.json().list.items.find((entry: { id: string }) => entry.id === stored.id);

      assert.equal(product.quantity, 3);
      assert.equal(product.purchasedQuantity, purchasedQuantity);
      assert.equal(product.purchased, purchased);
      assert.equal((await db.shoppingItem.findUniqueOrThrow({ where: { id: stored.id } })).purchasedQuantity, purchasedQuantity);
    }

    for (const purchasedQuantity of [-1, 1.5, 1000]) {
      assert.equal((await app.inject({
        method: "PATCH", url: itemUrl, headers, payload: { purchasedQuantity },
      })).statusCode, 400);
    }

    const login = await app.inject({
      method: "POST",
      url: "/api/auth/login",
      headers: writeHeaders,
      payload: { email: emails[0], password: "senha segura de teste" },
    });
    const newCookie = String(login.headers["set-cookie"]).split(";")[0];
    const reread = await app.inject({
      method: "GET",
      url,
      headers: { cookie: newCookie },
    });

    assert.equal(reread.json().list.name, "Mensal");
    assert.equal(reread.json().list.category, "Sem categoria");
    assert.equal(reread.json().list.items.length, 2);
    assert.equal(reread.json().list.items.find((entry: { id: string }) => entry.id === stored.id).purchasedQuantity, 0);
    assert.equal(
      (await app.inject({ method: "DELETE", url: itemUrl, headers }))
        .statusCode,
      204,
    );
    assert.equal(
      (await app.inject({ method: "DELETE", url, headers })).statusCode,
      204,
    );
    assert.equal(
      await db.shoppingItem.count({ where: { listId: list.id } }),
      0,
    );
    assert.equal(
      (await app.inject({ method: "GET", url, headers })).statusCode,
      404,
    );
  } finally {
    await db.user.deleteMany({ where: { email: { in: emails } } });
    await app.close();
  }
});
