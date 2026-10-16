import assert from 'node:assert/strict'
import { test } from 'node:test'
import { filterListsByCategory, getListCategories, listCategoryName } from '../src/services/listCategories.ts'
import type { ShoppingList } from '../src/types/shopping.ts'

const makeList = (id: string, category: string, completedAt: string | null = null, archivedAt: string | null = null): ShoppingList => ({
  id, name: id, category, budget: 0, completedAt, archivedAt,
  items: [{ id: `${id}-item`, name: 'Caderno', category: 'Papelaria', quantity: 1, price: 10, purchased: false }],
})

test('filtro usa a categoria da lista independentemente da categoria dos produtos', () => {
  const lists = [makeList('Mercado do mês', 'Mercado'), makeList('Material escolar', 'Escola'), makeList('Reposição', ' mercado ')]

  assert.deepEqual(filterListsByCategory(lists, ' MERCADO ').map((list) => list.id), ['Mercado do mês', 'Reposição'])
  assert.deepEqual(filterListsByCategory(lists, 'escola').map((list) => list.id), ['Material escolar'])
  assert.deepEqual(filterListsByCategory(lists, 'Papelaria'), [])
  assert.deepEqual(getListCategories(lists), ['Escola', 'Mercado'])
  assert.deepEqual(filterListsByCategory(lists, ''), lists)
  assert.equal(lists[0].items[0].category, 'Papelaria')
})

test('categorias de listas cobrem sem categoria, espaços, nomes novos e histórico', () => {
  const lists = [makeList('Sem tipo', ''), makeList('Outra', '  Material   escolar '), makeList('Finalizada', 'Escola', '2026-10-16'), makeList('Arquivada', 'Escola', '2026-10-16', '2026-10-16')]

  assert.equal(listCategoryName(lists[0]), 'Sem categoria')
  assert.deepEqual(filterListsByCategory(lists, 'Sem categoria').map((list) => list.id), ['Sem tipo'])
  assert.deepEqual(filterListsByCategory(lists, 'material escolar').map((list) => list.id), ['Outra'])
  assert.deepEqual(filterListsByCategory(lists, 'escola').map((list) => list.id), ['Finalizada', 'Arquivada'])
  assert.deepEqual(filterListsByCategory(lists, 'Casa'), [])
  assert.deepEqual(getListCategories([]), [])
})
