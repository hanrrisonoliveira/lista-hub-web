import assert from "node:assert/strict";
import { test } from "node:test";
import type { PrismaClient } from "@prisma/client";
import { buildApp } from "../src/build-app.mjs";

const config = {
  nodeEnv: "test", host: "localhost", port: 3000, databaseUrl: "unused",
  webOrigin: "http://localhost:5173", sessionTtlDays: 7, recoveryWorkerEnabled: false,
};
const db = { $disconnect: async () => {} } as unknown as PrismaClient;

test("fila de recuperação exige o segredo do cron e só existe quando configurada", async () => {
  const secret = "s".repeat(32);
  const app = await buildApp({ ...config, cronSecret: secret }, db, false);
  const disabled = await buildApp(config, db, false);
  const url = "/api/internal/recovery-emails";

  try {
    assert.equal((await app.inject({ method: "GET", url })).statusCode, 401);
    assert.equal((await app.inject({ method: "GET", url, headers: { authorization: `Bearer ${"x".repeat(32)}` } })).statusCode, 401);
    const accepted = await app.inject({ method: "GET", url, headers: { authorization: `Bearer ${secret}` } });

    assert.equal(accepted.statusCode, 200, accepted.body);
    assert.deepEqual(accepted.json(), { status: "ok" });
    assert.equal((await disabled.inject({ method: "GET", url, headers: { authorization: `Bearer ${secret}` } })).statusCode, 404);
  } finally {
    await app.close();
    await disabled.close();
  }
});
