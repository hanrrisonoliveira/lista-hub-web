import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildQuickAddTiles, suggestionsApi } from '../src/services/suggestions.ts'

const suggestion = (name: string, uses: number) => ({
  name, category: 'Mercearia', quantity: 1, price: 10, uses, lastUsedAt: '2026-12-01T10:00:00.000Z',
})

test('junta produtos comprados antes e do modelo, sem repetir nomes', () => {
  const tiles = buildQuickAddTiles(
    [suggestion('Café', 4), suggestion('Arroz', 2)],
    [
      { id: 't1', name: ' café ', category: 'Bebidas', quantity: 2, price: 20 },
      { id: 't2', name: 'Feijão', category: 'Mercearia', note: 'carioca', quantity: 1, price: 8 },
    ],
    [],
  )

  assert.deepEqual(tiles.map((tile) => [tile.product.name, tile.uses]), [['Café', 4], ['Arroz', 2], ['Feijão', 0]])
  assert.equal(tiles[2].product.note, 'carioca')
  assert.equal('id' in tiles[2].product, false)
  assert.equal('lastUsedAt' in tiles[0].product, false)
})

test('aponta para o produto que já está na lista', () => {
  const item = { id: 'i1', name: 'ARROZ', category: 'Mercearia', quantity: 3, price: 10, purchased: false }
  const [tile] = buildQuickAddTiles([suggestion('Arroz', 1)], [], [item])

  assert.equal(tile.inList, item)
})

test('consulta as sugestões da conta', async () => {
  const originalFetch = globalThis.fetch
  let url = ''

  globalThis.fetch = async (input) => {
    url = String(input)

    return new Response(JSON.stringify({ suggestions: [suggestion('Leite', 1)] }), { status: 200 })
  }

  try {
    assert.equal((await suggestionsApi.all()).suggestions[0].name, 'Leite')
    assert.equal(url, '/api/suggestions')
  } finally {
    globalThis.fetch = originalFetch
  }
})
