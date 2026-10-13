import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { loadMonthlyTemplate, saveMonthlyTemplate } from '../src/services/monthlyTemplateStorage.ts'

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

test('preserva nome, produtos, quantidade e centavos ao recarregar o modelo', () => {
  const template = {
    name: 'Minha lista mensal',
    items: [{ id: 'coffee', name: 'Café', category: 'Mercearia', quantity: 2, price: 12.5 }],
  }

  assert.equal(saveMonthlyTemplate(template), true)
  assert.deepEqual(loadMonthlyTemplate(), template)
})

test('inicia um modelo vazio quando não há dados salvos', () => {
  assert.deepEqual(loadMonthlyTemplate(), { name: 'Produtos do mês', items: [] })
})

test('preserva a marca principal e alternativa ao recarregar o modelo', () => {
  const template = {
    name: 'Mensal',
    items: [
      {
        id: '1',
        name: 'Arroz',
        category: 'Mercearia',
        brand: 'Principal',
        alternativeBrand: 'Alternativa',
        quantity: 2,
        price: 10,
      },
    ],
  }

  assert.equal(saveMonthlyTemplate(template), true)
  assert.deepEqual(loadMonthlyTemplate(), template)
})

test('valida os campos de marca salvos no modelo', () => {
  for (const field of ['brand', 'alternativeBrand']) {
    for (const value of [null, 123, 'x'.repeat(81)]) {
      stored = JSON.stringify({
        name: 'Mensal',
        items: [{ id: '1', name: 'Arroz', quantity: 1, price: 10, [field]: value }],
      })
      assert.deepEqual(loadMonthlyTemplate(), { name: 'Produtos do mês', items: [] })
    }
  }
})

test('migra produtos antigos sem perder os dados ao adicionar categorias', () => {
  stored = JSON.stringify({
    name: 'Modelo antigo',
    items: [{ id: 'rice', name: 'Arroz', quantity: 2, price: 8.75 }],
  })
  assert.deepEqual(loadMonthlyTemplate(), {
    name: 'Modelo antigo',
    items: [{ id: 'rice', name: 'Arroz', quantity: 2, price: 8.75, category: 'Sem categoria' }],
  })
})

test('ignora categorias inválidas e normaliza espaços de categorias salvas', () => {
  for (const category of [null, 123, '', '   ', 'x'.repeat(81)]) {
    stored = JSON.stringify({
      name: 'Mensal',
      items: [{ id: '1', name: 'Arroz', quantity: 1, price: 10, category }],
    })
    assert.deepEqual(loadMonthlyTemplate(), { name: 'Produtos do mês', items: [] })
  }

  stored = JSON.stringify({
    name: 'Mensal',
    items: [{ id: '1', name: 'Arroz', quantity: 1, price: 10, category: '  Minha   categoria  ' }],
  })
  assert.equal(loadMonthlyTemplate().items[0]?.category, 'Minha categoria')
})

test('ignora JSON corrompido e produtos com dados inválidos', () => {
  for (const value of [
    '{',
    '{"name":"Mensal","items":[{"id":"1","name":"Arroz","quantity":-1,"price":10}]}',
    '{"name":"Mensal","items":[null]}',
  ]) {
    stored = value
    assert.deepEqual(loadMonthlyTemplate(), { name: 'Produtos do mês', items: [] })
  }
})

test('continua funcionando quando o navegador bloqueia o armazenamento', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Armazenamento bloqueado')
    },
  })
  assert.deepEqual(loadMonthlyTemplate(), { name: 'Produtos do mês', items: [] })
  assert.equal(saveMonthlyTemplate({ name: 'Mensal', items: [] }), false)
})
