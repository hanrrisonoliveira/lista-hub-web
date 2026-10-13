import assert from "node:assert/strict";
import { test } from "node:test";
import type { PrismaClient } from "@prisma/client";
import { buildApp } from "../src/build-app.mjs";
import { AuthService } from "../src/services/auth.service.mjs";
import { hashPassword } from "../src/services/password.service.mjs";
import { AppError } from "../src/middlewares/error-handler.mjs";

test("recuperação sem SMTP responde indisponível sem consultar a conta e protege origem e schemas", async () => {
  const app = await buildApp({
    nodeEnv: "test", host: "0.0.0.0", port: 3000, databaseUrl: "unused",
    webOrigin: "http://localhost:5173", sessionTtlDays: 7,
  }, { $disconnect: async () => {} } as unknown as PrismaClient, false);
  const headers = { "x-requested-with": "Listahub", origin: "http://localhost:5173" };

  try {
    for (const email of ["known@example.com", "missing@example.com"]) {
      const response = await app.inject({ method: "POST", url: "/api/auth/forgot-password", headers, payload: { email } });

      assert.equal(response.statusCode, 503);
      assert.equal(response.json().error.code, "RECOVERY_UNAVAILABLE");
    }

    assert.equal((await app.inject({ method: "POST", url: "/api/auth/forgot-password", headers, payload: { email: "invalid" } })).statusCode, 400);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/forgot-password", headers: { ...headers, origin: "https://attacker.example" }, payload: { email: "known@example.com" } })).statusCode, 403);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/reset-password", headers, payload: { token: "a".repeat(43), password: "curta" } })).statusCode, 400);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/reset-password", headers, payload: { token: "invalid", password: "senha nova longa" } })).statusCode, 400);
    assert.equal((await app.inject({ method: "POST", url: "/api/auth/reset-password", payload: { token: "a".repeat(43), password: "senha nova longa" } })).statusCode, 403);
  } finally {
    await app.close();
  }
});

test("login não cria sessão com senha antiga quando uma redefinição ocorreu durante a verificação", async () => {
  const passwordHash = await hashPassword("senha antiga segura");
  let sessionCreated = false;
  const db = {
    $executeRaw: async () => 0,
    $queryRaw: async () => [{ attempts: 1 }],
    user: { findUnique: async () => ({ id: "user", passwordHash }) },
    $transaction: async (work: (tx: unknown) => Promise<void>) => work({
      $queryRaw: async () => [],
      user: { findUnique: async () => ({ passwordHash: "senha alterada pela recuperação" }) },
      session: { create: async () => { sessionCreated = true; } },
    }),
  } as unknown as PrismaClient;

  await assert.rejects(new AuthService(db, 7).login({ email: "test@example.com", password: "senha antiga segura" }),
    (error: unknown) => error instanceof AppError && error.code === "INVALID_CREDENTIALS");
  assert.equal(sessionCreated, false);
});
