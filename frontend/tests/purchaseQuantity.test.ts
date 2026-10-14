import assert from 'node:assert/strict'
import { test } from 'node:test'
import { purchasedQuantity, purchaseDetail, purchaseExcess, budgetEstimate } from '../src/services/purchaseQuantity.ts'

const item = { id: 'arroz', name: 'Arroz', category: 'Mercearia', quantity: 2, price: 18.9, purchased: false }

test('estimativa acompanha o carrinho quando ultrapassa o planejado e preserva compras pendentes', () => {
  assert.equal(budgetEstimate([{ ...item, price: 10, purchasedQuantity: 3 }]), 30)
  assert.equal(budgetEstimate([{ ...item, price: 10, purchasedQuantity: 1 }]), 20)
  assert.equal(budgetEstimate([]), 0)
  const lists = [
    { budget: 25, items: [{ ...item, price: 10, purchasedQuantity: 3 }] },
    { budget: 100, items: [{ ...item, price: 10, purchasedQuantity: 0 }] },
    { budget: 0, items: [{ ...item, price: 10, purchasedQuantity: 99 }] },
  ]

  assert.equal(lists.reduce((sum, list) => sum + (list.budget > 0 ? Math.max(budgetEstimate(list.items) - list.budget, 0) : 0), 0), 5)
})

test('compra parcial entra no carrinho e mostra o que falta; excedente mantém o valor real', () => {
  const partial = { ...item, purchasedQuantity: 1 }
  const extra = { ...item, purchased: true, purchasedQuantity: 3 }

  assert.equal(purchaseDetail(partial), 'Falta 1 un.')
  assert.equal(purchasedQuantity(partial) * partial.price, 18.9)
  assert.equal(purchaseDetail(extra), '1 un. a mais')
  assert.equal(Math.round(purchasedQuantity(extra) * extra.price * 100), 5670)
  assert.equal(purchaseDetail({ ...item, purchased: true, purchasedQuantity: 2 }), 'Comprado')
  assert.equal(purchaseDetail({ ...extra, purchased: false, purchasedQuantity: 0 }), 'Pendente')
})

test('dados antigos preservam a quantidade planejada como comprada', () => {
  assert.equal(purchasedQuantity(item), 0)
  assert.equal(purchasedQuantity({ ...item, purchased: true }), 2)
})

test('somatório do excedente soma unidades extras sem descontar compras parciais', () => {
  const excess = purchaseExcess([
    { ...item, purchased: true, purchasedQuantity: 3 },
    { ...item, id: 'cafe', price: 10, purchased: true, purchasedQuantity: 4 },
    { ...item, id: 'leite', price: 100, purchasedQuantity: 1 },
    { ...item, id: 'antigo', purchased: true },
  ])

  assert.equal(excess.quantity, 3)
  assert.equal(Math.round(excess.amount * 100), 3890)
  assert.deepEqual(purchaseExcess([]), { quantity: 0, amount: 0 })
})
