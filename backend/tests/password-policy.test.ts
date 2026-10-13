import assert from "node:assert/strict";
import { test } from "node:test";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import { authRoutes } from "../src/routes/auth.routes.mjs";
import type { AuthService } from "../src/services/auth.service.mjs";
import type { PasswordRecoveryService } from "../src/services/password-recovery.service.mjs";

test("cadastro e redefinição aceitam 8 a 30 caracteres e login preserva senhas anteriores", async () => {
  const app = Fastify();
  const result = {
    user: { id: "user", name: "Maria", email: "maria@example.com", createdAt: new Date() },
    token: "a".repeat(43), expiresAt: new Date(Date.now() + 60000),
  };
  const service = {
    register: async () => result,
    login: async () => result,
  } as unknown as AuthService;

  await app.register(cookie);
  authRoutes(app, service, {
    nodeEnv: "test", host: "localhost", port: 3000, databaseUrl: "unused",
    webOrigin: "http://localhost:5173", sessionTtlDays: 7,
  }, { reset: async () => {} } as unknown as PasswordRecoveryService);

  try {
    for (const length of [7, 8, 30, 31]) {
      const accepted = length >= 8 && length <= 30;
      const password = "a".repeat(length);
      const registration = await app.inject({
        method: "POST", url: "/api/auth/register",
        payload: { name: "Maria", email: "maria@example.com", password },
      });

      assert.equal(registration.statusCode, accepted ? 201 : 400, `cadastro: ${length}`);
      const reset = await app.inject({
        method: "POST", url: "/api/auth/reset-password",
        payload: { token: "a".repeat(43), password },
      });

      assert.equal(reset.statusCode, accepted ? 204 : 400, `redefinição: ${length}`);
    }

    for (const length of [8, 128]) {
      const login = await app.inject({
        method: "POST", url: "/api/auth/login",
        payload: { email: "maria@example.com", password: "a".repeat(length) },
      });

      assert.equal(login.statusCode, 200, `login: ${length}`);
    }
  } finally {
    await app.close();
  }
});
