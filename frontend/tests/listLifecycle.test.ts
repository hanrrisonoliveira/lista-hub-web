import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listStatus } from '../src/services/listLifecycle.ts'
import type { ShoppingList } from '../src/types/shopping.ts'

test('situação da lista depende da decisão de finalizar, preservando progresso parcial', () => {
  const list: ShoppingList = {
    id: 'lista', name: 'Compras', category: 'Mercado', budget: 100, completedAt: null, archivedAt: null,
    items: [{ id: 'arroz', name: 'Arroz', category: 'Mercearia', quantity: 3, price: 10, purchased: false, purchasedQuantity: 1 }],
  }
  const completed = { ...list, completedAt: '2026-10-16T12:00:00.000Z' }
  const archived = { ...completed, archivedAt: '2026-10-16T13:00:00.000Z' }

  assert.equal(listStatus(list), 'active')
  assert.equal(listStatus(completed), 'completed')
  assert.equal(listStatus(archived), 'archived')
  assert.equal(listStatus({ ...archived, archivedAt: null }), 'completed')
  assert.equal(listStatus({ ...archived, archivedAt: null, completedAt: null }), 'active')
  assert.equal(listStatus({ ...list, items: [{ ...list.items[0], purchased: true, purchasedQuantity: 3 }] }), 'active')
  assert.equal(listStatus({ ...completed, items: [] }), 'completed')
  assert.equal(list.items[0].purchasedQuantity, 1)
})
