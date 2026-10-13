import assert from "node:assert/strict";
import { test } from "node:test";
import { allowedOrigins } from "../src/middlewares/allowed-origins.mjs";
import type { Config } from "../src/config.mjs";

const config: Config = {
  nodeEnv: "development",
  host: "0.0.0.0",
  port: 3000,
  databaseUrl: "unused",
  webOrigin: "http://localhost:5173",
  sessionTtlDays: 7,
};

test("desenvolvimento permite aliases locais apenas na porta e protocolo configurados", () => {
  const origins = allowedOrigins(config);

  assert.ok(origins.includes("http://127.0.0.1:5173"));
  assert.ok(origins.includes("http://[::1]:5173"));
  assert.ok(!origins.includes("http://localhost:5174"));
  assert.ok(!origins.includes("https://localhost:5173"));
  assert.ok(!origins.includes("http://evil.example:5173"));
});

test("produção e teste preservam apenas a origem configurada", () => {
  for (const nodeEnv of ["production", "test"])
    assert.deepEqual(allowedOrigins({ ...config, nodeEnv }), [
      config.webOrigin,
    ]);
  assert.deepEqual(
    allowedOrigins({ ...config, webOrigin: "https://app.example.com" }),
    ["https://app.example.com"],
  );
});
