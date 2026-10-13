import assert from "node:assert/strict";
import { test } from "node:test";
import {
  hashPassword,
  verifyPassword,
} from "../src/services/password.service.mjs";

test("hash usa salt único e verifica a senha sem armazenar texto puro", async () => {
  const password = "senha longa de teste";
  const first = await hashPassword(password);
  const second = await hashPassword(password);

  assert.notEqual(first, second);
  assert.ok(!first.includes(password));
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword("outra senha", first), false);
  assert.equal(await verifyPassword(password, "hash inválido"), false);
});
