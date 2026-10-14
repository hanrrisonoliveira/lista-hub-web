import assert from "node:assert/strict";
import { test } from "node:test";
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import type { PrismaClient } from "@prisma/client";
import { requestRateStore } from "../src/services/request-rate-store.mjs";

test("falha do store compartilhado bloqueia a requisição sem expor detalhes do banco", async () => {
  const db = { $transaction: async () => { throw new Error("postgresql://private:secret@db"); } } as unknown as PrismaClient;
  const app = Fastify();
  let called = false;

  await app.register(rateLimit, { store: requestRateStore(db), skipOnError: false });
  app.get("/probe", async () => { called = true;

    return { ok: true }; });

  try {
    const response = await app.inject({ method: "GET", url: "/probe" });

    assert.equal(response.statusCode, 500);
    assert.equal(called, false);
    assert.doesNotMatch(response.body, /private|secret|postgresql/);
  } finally {
    await app.close();
  }
});
