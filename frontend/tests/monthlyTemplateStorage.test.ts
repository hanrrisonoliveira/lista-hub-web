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
    items: [{ id: 'coffee', name: 'Café', quantity: 2, price: 12.5 }],
  }
  assert.equal(saveMonthlyTemplate(template), true)
  assert.deepEqual(loadMonthlyTemplate(), template)
})

test('inicia um modelo vazio quando não há dados salvos', () => {
  assert.deepEqual(loadMonthlyTemplate(), { name: 'Produtos do mês', items: [] })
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
