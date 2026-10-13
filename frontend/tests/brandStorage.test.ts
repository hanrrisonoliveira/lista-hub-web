import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  loadBrands,
  mergeBrands,
  renameBrand,
  replaceItemBrand,
  resolveProductBrands,
  saveBrands,
} from '../src/services/brandStorage.ts'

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

test('persiste o cadastro e mantém renomeações e exclusões ao recarregar', () => {
  assert.deepEqual(loadBrands(), [])
  assert.equal(saveBrands(['Marca A', 'Marca B']), true)
  assert.deepEqual(loadBrands(), ['Marca A', 'Marca B'])
  saveBrands(renameBrand(loadBrands(), 'Marca A', 'Marca C').filter((brand) => brand !== 'Marca B'))
  assert.deepEqual(loadBrands(), ['Marca C'])
})

test('normaliza e valida marcas sem criar duplicatas', () => {
  assert.deepEqual(mergeBrands([' Minha   marca ', 'minha marca', '', 'x'.repeat(81)]), [
    'Minha marca',
  ])
  assert.throws(() => renameBrand(['A', 'B'], 'A', ' b '), /Já existe/)
  assert.throws(() => renameBrand(['A'], 'A', ' '), /Informe/)
})

test('recupera cadastro inválido e funciona com armazenamento bloqueado', () => {
  for (const value of ['{', 'null', '{}']) {
    stored = value
    assert.deepEqual(loadBrands(), [])
  }

  stored = JSON.stringify([null, 123, 'A'])
  assert.deepEqual(loadBrands(), ['A'])
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('Bloqueado')
    },
  })
  assert.deepEqual(loadBrands(), [])
  assert.equal(saveBrands(['A']), false)
})

test('atualiza preferência e alternativa preservando os produtos', () => {
  const items = [
    { id: '1', brand: 'A', alternativeBrand: 'B', purchased: true, price: 10 },
    { id: '2', brand: 'C', alternativeBrand: 'a', purchased: false, price: 5 },
  ]
  const renamed = replaceItemBrand(items, 'A', 'Nova')

  assert.equal(renamed[0].brand, 'Nova')
  assert.equal(renamed[1].alternativeBrand, 'Nova')
  const removed = replaceItemBrand(renamed, 'Nova')

  assert.equal(removed[0].brand, undefined)
  assert.equal(removed[0].alternativeBrand, 'B')
  assert.equal(removed[1].brand, 'C')
  assert.equal(removed[1].alternativeBrand, undefined)
  assert.equal(removed[0].purchased, true)
  assert.equal(removed[0].price, 10)
  assert.equal(items[0].brand, 'A')
})

test('permite campos opcionais e criar marcas direto no produto', () => {
  const data = new FormData()

  assert.deepEqual(resolveProductBrands(data, []), {
    brand: undefined,
    alternativeBrand: undefined,
  })
  data.set('brand', '__new__')
  data.set('new-brand', ' marca   A ')
  data.set('alternativeBrand', 'Marca B')
  assert.deepEqual(resolveProductBrands(data, ['Marca A', 'Marca B']), {
    brand: 'Marca A',
    alternativeBrand: 'Marca B',
  })
  data.set('alternativeBrand', '__new__')
  data.set('new-alternativeBrand', 'MARCA A')
  assert.throws(() => resolveProductBrands(data, ['Marca A']), /diferente/)
})
