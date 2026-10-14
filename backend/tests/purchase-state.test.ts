import assert from "node:assert/strict";
import { test } from "node:test";
import { purchaseState } from "../src/services/purchase-state.mjs";

test("quantidade comprada distingue compra parcial, completa, excedente e remoção", () => {
  const current = { quantity: 2, purchasedQuantity: 0, purchased: false };

  assert.deepEqual(purchaseState({ purchasedQuantity: 1 }, current), { purchasedQuantity: 1, purchased: false });
  assert.deepEqual(purchaseState({ purchasedQuantity: 2 }, current), { purchasedQuantity: 2, purchased: true });
  assert.deepEqual(purchaseState({ purchasedQuantity: 3 }, current), { purchasedQuantity: 3, purchased: true });
  assert.deepEqual(purchaseState({ purchasedQuantity: 0 }, { ...current, purchasedQuantity: 3, purchased: true }), { purchasedQuantity: 0, purchased: false });
});

test("checkbox preenche ou zera a compra e edição do planejado preserva o comprado", () => {
  const current = { quantity: 2, purchasedQuantity: 3, purchased: true };

  assert.deepEqual(purchaseState({ purchased: true, quantity: 4 }, current), { purchasedQuantity: 4, purchased: true });
  assert.deepEqual(purchaseState({ purchased: false }, current), { purchasedQuantity: 0, purchased: false });
  assert.deepEqual(purchaseState({ quantity: 4 }, current), { purchasedQuantity: 3, purchased: false });
  assert.deepEqual(purchaseState({ quantity: 1 }, current), { purchasedQuantity: 3, purchased: true });
  assert.deepEqual(purchaseState({ purchased: true, purchasedQuantity: 1 }, current), { purchasedQuantity: 1, purchased: false });
  assert.deepEqual(purchaseState({ quantity: 2 }), { purchasedQuantity: 0, purchased: false });
});
