import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  groupItemsByCategory,
  loadCategories,
  mergeCategories,
  defaultCategory,
  saveCategories,
  renameCategory,
  replaceItemCategory,
} from '../src/services/categoryStorage.ts'

const legacyCategories = [defaultCategory, 'Limpeza', 'Bebidas']

let stored: string | null

beforeEach(() => {
  stored = null
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => stored,
      setItem: (_key: string, value: string) => {
        stored = value
      },
    },
  })
})

test('inicia apenas com Sem categoria e recupera categorias personalizadas', () => {
  assert.deepEqual(loadCategories(), [defaultCategory])
  assert.equal(saveCategories([defaultCategory, 'Bebê']), true)
  assert.deepEqual(loadCategories(), [defaultCategory, 'Bebê'])
})

test('evita duplicatas com diferenças de caixa e espaços', () => {
  assert.deepEqual(
    mergeCategories(['Mercearia', ' mercearia ', 'Para   bebê', 'para bebê', '', 'x'.repeat(81)]),
    ['Mercearia', 'Para bebê'],
  )
})

test('recupera categorias válidas sem falhar com armazenamento inválido', () => {
  for (const value of ['{', 'null', '{}', '123']) {
    stored = value
    assert.deepEqual(loadCategories(), [defaultCategory])
  }

  stored = JSON.stringify([...legacyCategories, null, 1, 'Bebê', 'limpeza'])
  assert.deepEqual(loadCategories(), [...legacyCategories, 'Bebê'])
})

test('preserva categorias antigas e persiste sua edição e exclusão ao recarregar', () => {
  stored = JSON.stringify(legacyCategories)
  assert.deepEqual(loadCategories(), legacyCategories)
  const renamed = renameCategory(loadCategories(), 'Limpeza', 'Casa')
  const updated = renamed.filter((category) => category !== 'Bebidas')

  assert.equal(saveCategories(updated), true)
  assert.deepEqual(loadCategories(), updated)
  assert.ok(!loadCategories().includes('Limpeza'))
  assert.ok(!loadCategories().includes('Bebidas'))
})

test('valida nomes duplicados e preserva a categoria fixa', () => {
  assert.throws(() => renameCategory(legacyCategories, 'Limpeza', ' bebidas '), /Já existe/)
  assert.throws(() => renameCategory(legacyCategories, 'Limpeza', '   '), /Informe/)
  assert.throws(() => renameCategory(legacyCategories, 'Limpeza', 'x'.repeat(81)), /Informe/)
  assert.throws(() => renameCategory(legacyCategories, 'Sem categoria', 'Outra'), /fixa/)
  assert.ok(renameCategory(legacyCategories, 'Limpeza', ' limpeza ').includes('limpeza'))
})

test('renomeia e desvincula categorias sem perder dados dos produtos', () => {
  const items = [
    { id: '1', category: 'Limpeza', name: 'Sabão', quantity: 2, price: 5, purchased: true },
    { id: '2', category: 'Bebidas', name: 'Suco', quantity: 1, price: 8, purchased: false },
  ]
  const renamed = replaceItemCategory(items, 'Limpeza', 'Casa')

  assert.deepEqual(renamed, [{ ...items[0], category: 'Casa' }, items[1]])
  assert.deepEqual(replaceItemCategory(renamed, 'Casa', 'Sem categoria'), [
    { ...items[0], category: 'Sem categoria' },
    items[1],
  ])
  assert.equal(items[0].category, 'Limpeza')
})

test('funciona em memória quando o armazenamento está bloqueado', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Bloqueado')
    },
  })
  assert.deepEqual(loadCategories(), [defaultCategory])
  assert.equal(saveCategories(['Bebê']), false)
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
