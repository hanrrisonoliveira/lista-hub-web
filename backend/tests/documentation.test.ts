import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import type { PrismaClient } from "@prisma/client";
import { buildApp } from "../src/build-app.mjs";

test("produção inicia sem Swagger e mantém autenticação protegida", async () => {
  const app = await buildApp(
    {
      nodeEnv: "production",
      host: "0.0.0.0",
      port: 3000,
      databaseUrl: "unused",
      webOrigin: "https://lista-hub-web.vercel.app",
      sessionTtlDays: 7,
      recoveryWorkerEnabled: false,
    },
    {
      $disconnect: async () => {},
      $transaction: async (work: (tx: unknown) => Promise<unknown>) => work({
        $executeRaw: async () => 0,
        $queryRaw: async () => [{ current: 1, ttl: 60000 }],
      }),
    } as unknown as PrismaClient,
    false,
  );

  try {
    assert.equal(app.hasDecorator("swagger"), false);
    for (const url of ["/docs/", "/docs/json", "/docs/yaml"])
      assert.equal((await app.inject({ method: "GET", url })).statusCode, 404);
    assert.equal((await app.inject({ method: "GET", url: "/api/auth/me" })).statusCode, 401);
  } finally {
    await app.close();
  }
});

test("Swagger documenta as rotas e mantém proteção nas escritas", async () => {
  const app = await buildApp(
    {
      nodeEnv: "development",
      host: "0.0.0.0",
      port: 3000,
      databaseUrl: "unused",
      webOrigin: "http://localhost:5173",
      sessionTtlDays: 7,
    },
    {
      $disconnect: async () => {},
      session: { deleteMany: async () => ({ count: 0 }) },
    } as unknown as PrismaClient,
    false,
  );

  try {
    const result = await app.inject({ method: "GET", url: "/docs/json" });

    assert.equal(result.statusCode, 200);
    const spec = result.json();

    assert.equal(spec.openapi, "3.0.3");
    assert.equal(
      Object.values(spec.paths).reduce(
        (count: number, path) => count + Object.keys(path as object).length,
        0,
      ),
      41,
    );
    assert.equal(
      spec.components.securitySchemes.session.name,
      "listahub_session",
    );
    assert.deepEqual(spec.paths["/api/lists"].get.security, [{ session: [] }]);
    assert.deepEqual(spec.paths["/api/list-categories"].get.security, [{ session: [] }]);
    assert.ok(spec.paths["/api/list-categories/{name}"].patch.responses[409]);

    for (const action of ["complete", "archive", "restore", "reopen"]) {
      const operation = spec.paths[`/api/lists/{id}/${action}`].post;

      assert.deepEqual(operation.security, [{ session: [] }]);
      assert.ok(operation.responses[200]);
      assert.ok(operation.responses[409]);
      assert.equal(operation.responses[201], undefined);
    }

    assert.deepEqual(spec.paths["/api/monthly-template"].put.security, [{ session: [] }]);
    assert.deepEqual(spec.paths["/api/templates"].post.security, [{ session: [] }]);
    assert.ok(spec.paths["/api/templates/{id}"].put.responses[200]);
    assert.equal(spec.paths["/api/templates/{id}"].delete.responses[204].content, undefined);
    assert.deepEqual(spec.paths["/api/suggestions"].get.security, [{ session: [] }]);
    assert.deepEqual(spec.paths["/api/suggestions"].get.tags, ["Listas"]);
    assert.ok(spec.paths["/api/suggestions"].get.responses[200].content["application/json"].schema.properties.suggestions);
    assert.deepEqual(spec.paths["/api/categories/order"].put.security, [{ session: [] }]);
    assert.ok(spec.paths["/api/categories/order"].put.responses[200]);
    assert.ok(spec.paths["/api/categories/{name}"].delete.responses[200]);
    assert.ok(spec.paths["/api/brands/{name}"].patch.responses[409]);
    assert.equal(
      spec.paths["/api/lists/{id}/items/{itemId}"].patch.requestBody.required,
      true,
    );
    assert.ok(spec.paths["/api/auth/register"].post.responses[409]);
    assert.ok(spec.paths["/api/auth/forgot-password"].post.responses[202]);
    assert.ok(spec.paths["/api/auth/forgot-password"].post.responses[503]);
    assert.equal(spec.paths["/api/auth/reset-password"].post.responses[204].content, undefined);
    assert.deepEqual(spec.paths["/api/auth/reset-password"].post.security, []);
    assert.deepEqual(spec.paths["/api/auth/change-password"].post.security, [{ session: [] }]);
    assert.equal(
      spec.paths["/api/auth/logout"].post.responses[204].content,
      undefined,
    );
    const page = await app.inject({ method: "GET", url: "/docs/" });

    assert.equal(page.statusCode, 200);
    assert.match(page.body, /swagger-ui/);
    const script = await app.inject({
      method: "GET",
      url: "/docs/static/swagger-initializer.js",
    });

    assert.equal(script.statusCode, 200);
    assert.match(script.body, /X-Requested-With/);
    // Exercise the function serialized into the browser's initializer, where
    // specification fetches may omit both method and headers.
    const serialized = script.body.match(
      /function\s*\(request\)\s*\{[\s\S]*?return request;?\s*\}/,
    );

    assert.ok(serialized);
    const intercept = runInNewContext(`(${serialized[0]})`) as (request: {
      method?: string;
      headers?: Record<string, string>;
    }) => { method?: string; headers?: Record<string, string> };
    const specificationRequest = {};

    assert.equal(intercept(specificationRequest), specificationRequest);
    assert.equal(intercept({ method: "get" }).headers, undefined);
    const writeRequest = {
      method: "post",
      headers: { "Content-Type": "application/json" },
    };

    assert.equal(
      intercept(writeRequest).headers?.["X-Requested-With"],
      "Listahub",
    );
    assert.equal(writeRequest.headers["Content-Type"], "application/json");
    assert.equal(
      intercept({ method: "DELETE" }).headers?.["X-Requested-With"],
      "Listahub",
    );
    assert.ok(page.headers["content-security-policy"]);
    const logout = {
      method: "POST" as const,
      url: "/api/auth/logout",
      headers: {
        origin: "http://localhost:3000",
        "x-requested-with": "Listahub",
      },
    };

    assert.equal((await app.inject(logout)).statusCode, 204);
    assert.equal(
      (
        await app.inject({
          ...logout,
          headers: { ...logout.headers, origin: "https://evil.example" },
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (
        await app.inject({
          ...logout,
          headers: { origin: "http://localhost:3000" },
        })
      ).statusCode,
      403,
    );
    assert.equal(
      (await app.inject({ method: "GET", url: "/api/lists" })).statusCode,
      401,
    );
  } finally {
    await app.close();
  }
});
