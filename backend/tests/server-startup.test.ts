import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("entrypoint termina de carregar quando a plataforma intercepta listen", () => {
  const result = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", `
    import http from 'node:http';
    let intercepted = false;
    http.Server.prototype.listen = function () {
      intercepted = true;
      return this;
    };
    await import('./src/server.mts');
    await new Promise(setImmediate);
    if (!intercepted) throw new Error('listen não foi chamado');
    console.log('startup completed');
  `], {
    cwd: fileURLToPath(new URL("../", import.meta.url)),
    encoding: "utf8",
    timeout: 10000,
    env: {
      ...process.env,
      NODE_ENV: "production",
      DATABASE_URL: "postgresql://unused:unused@localhost:5432/unused",
      WEB_ORIGIN: "https://lista-hub-web.vercel.app",
      SMTP_HOST: "localhost",
      SMTP_PORT: "587",
      SMTP_SECURE: "false",
      SMTP_FROM: "ListaHub <no-reply@example.com>",
      SMTP_USER: "",
      SMTP_PASSWORD: "",
      VERCEL: "1",
    },
  });

  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /startup completed/);
});
