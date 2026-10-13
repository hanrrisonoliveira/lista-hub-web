import assert from 'node:assert/strict'
import { test } from 'node:test'
import { swapProductBrand } from '../src/services/productBrands.ts'

test('usa a marca alternativa preservando os dados e permitindo voltar à marca principal', () => {
  const item = {
    id: '1',
    name: 'Arroz',
    brand: 'Principal',
    alternativeBrand: 'Alternativa',
    quantity: 2,
    price: 10,
    purchased: false,
  }
  const swapped = swapProductBrand(item)

  assert.deepEqual(swapped, { ...item, brand: 'Alternativa', alternativeBrand: 'Principal' })
  assert.deepEqual(swapProductBrand(swapped), item)
  assert.equal(item.brand, 'Principal')
})

test('preserva produtos sem marca alternativa', () => {
  const item = { brand: 'Principal' }

  assert.equal(swapProductBrand(item), item)
})
