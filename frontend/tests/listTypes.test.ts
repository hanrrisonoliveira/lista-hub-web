import assert from 'node:assert/strict'
import { test } from 'node:test'
import { itemCountLabel, listTypeInfo, listTypes } from '../src/services/listTypes.ts'
import { starterTemplates } from '../src/services/starterTemplates.ts'

test('listas sem tipo, de cópias offline antigas, são tratadas como mercado', () => {
  assert.equal(listTypeInfo(undefined).type, 'MARKET')
  for (const { type } of listTypes) assert.equal(listTypeInfo(type).type, type)
  assert.equal(listTypeInfo('CHECKLIST').hasPrices, false)
  assert.equal(itemCountLabel(listTypeInfo('MARKET'), 1), '1 produto')
  assert.equal(itemCountLabel(listTypeInfo('CHECKLIST'), 0), '0 itens')
})

test('modelos prontos respeitam os limites da API e não repetem itens', () => {
  for (const template of starterTemplates) {
    assert.ok(template.items.length > 0)
    assert.equal(new Set(template.items.map((item) => item.name)).size, template.items.length)

    for (const item of template.items) {
      assert.ok(item.name.length <= 80 && item.category.length <= 80)
      assert.equal(item.quantity, 1)
      assert.equal(item.price, 0)
    }
  }
})
