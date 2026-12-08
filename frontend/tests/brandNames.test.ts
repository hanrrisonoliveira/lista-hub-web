import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  mergeBrands,
  renameBrand,
  resolveProductBrands,
} from '../src/services/brandNames.ts'

test('normaliza e valida marcas sem criar duplicatas', () => {
  assert.deepEqual(mergeBrands([' Minha   marca ', 'minha marca', '', 'x'.repeat(81)]), [
    'Minha marca',
  ])
  assert.throws(() => renameBrand(['A', 'B'], 'A', ' b '), /Já existe/)
  assert.throws(() => renameBrand(['A'], 'A', ' '), /Informe/)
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
