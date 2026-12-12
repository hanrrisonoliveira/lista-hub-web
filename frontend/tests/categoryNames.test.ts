import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  groupItemsByCategory,
  mergeCategories,
  defaultCategory,
  renameCategory,
} from '../src/services/categoryNames.ts'

const legacyCategories = [defaultCategory, 'Limpeza', 'Bebidas']

test('evita duplicatas com diferenças de caixa e espaços', () => {
  assert.deepEqual(
    mergeCategories(['Mercearia', ' mercearia ', 'Para   bebê', 'para bebê', '', 'x'.repeat(81)]),
    ['Mercearia', 'Para bebê'],
  )
})

test('valida nomes duplicados e preserva a categoria fixa', () => {
  assert.throws(() => renameCategory(legacyCategories, 'Limpeza', ' bebidas '), /Já existe/)
  assert.throws(() => renameCategory(legacyCategories, 'Limpeza', '   '), /Informe/)
  assert.throws(() => renameCategory(legacyCategories, 'Limpeza', 'x'.repeat(81)), /Informe/)
  assert.throws(() => renameCategory(legacyCategories, 'Sem categoria', 'Outra'), /fixa/)
  assert.ok(renameCategory(legacyCategories, 'Limpeza', ' limpeza ').includes('limpeza'))
})

test('agrupa produtos por categoria sem alterar a lista ou perder o estado de compra', () => {
  const items = [
    { id: '1', category: 'Limpeza', purchased: true },
    { id: '2', category: 'Bebidas', purchased: false },
    { id: '3', category: 'Limpeza', purchased: false },
  ]

  assert.deepEqual(groupItemsByCategory(items), [
    { category: 'Bebidas', items: [items[1]] },
    { category: 'Limpeza', items: [items[0], items[2]] },
  ])
  assert.deepEqual(
    items.map((item) => item.id),
    ['1', '2', '3'],
  )
  assert.deepEqual(groupItemsByCategory([]), [])
})

test('agrupa na ordem do mercado e deixa as demais categorias em ordem alfabética', () => {
  const items = [
    { category: 'Bebidas' }, { category: 'Limpeza' }, { category: 'Açougue' }, { category: 'Hortifrúti' },
  ]

  assert.deepEqual(
    groupItemsByCategory(items, ['hortifrúti', 'Limpeza']).map((group) => group.category),
    ['Hortifrúti', 'Limpeza', 'Açougue', 'Bebidas'],
  )
})
