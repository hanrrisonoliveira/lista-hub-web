import assert from 'node:assert/strict'
import { test } from 'node:test'
import { listsApi } from '../src/services/lists.ts'

test('listas enviam a sessão e preservam erros sem confirmar gravações', async () => {
  const original = globalThis.fetch
  const calls: { url: string; options?: RequestInit }[] = []
  let status = 200
  const list = { id: 'list-id', name: 'Compras', category: 'Mercado', budget: 100.15, items: [] }

  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options })

    return status === 204
      ? new Response(null, { status })
      : new Response(
        JSON.stringify(
          status === 404
            ? { error: { message: 'Lista ou produto não encontrado.' } }
            : { lists: [list], list },
        ),
        { status },
      )
  }

  try {
    assert.deepEqual((await listsApi.all()).lists, [list])
    await listsApi.create('Compras', [
      { name: 'Arroz', quantity: 2, price: 10.15, category: 'Mercearia' },
    ], 'Mercado')
    assert.equal(JSON.parse(String(calls.at(-1)?.options?.body)).category, 'Mercado')

    for (const category of ['', '   ', undefined]) {
      await listsApi.create('Teste', [], category)
      assert.deepEqual(JSON.parse(String(calls.at(-1)?.options?.body)), { name: 'Teste', items: [] })
    }

    await listsApi.update(list.id, { category: 'Escola' })
    assert.deepEqual(JSON.parse(String(calls.at(-1)?.options?.body)), { category: 'Escola' })
    await listsApi.update(list.id, { budget: 120.35 })

    for (const action of ['complete', 'archive', 'restore', 'reopen'] as const) {
      assert.deepEqual((await listsApi.transition(list.id, action)).list, list)
      assert.equal(calls.at(-1)?.url, `/api/lists/list-id/${action}`)
      assert.equal(calls.at(-1)?.options?.method, 'POST')
      assert.equal(calls.at(-1)?.options?.body, undefined)
    }

    await listsApi.addItem(list.id, {
      name: 'Café',
      quantity: 1,
      price: 12.99,
      category: 'Mercearia',
    })
    await listsApi.updateItem(list.id, 'item-id', { purchased: true, brand: null })
    assert.equal(calls.at(-1)?.url, '/api/lists/list-id/items/item-id')
    assert.deepEqual(JSON.parse(String(calls.at(-1)?.options?.body)), {
      purchased: true,
      brand: null,
    })

    for (const call of calls) {
      assert.equal(call.options?.credentials, 'include')
      assert.equal(
        (call.options?.headers as Record<string, string>)['X-Requested-With'],
        'Listahub',
      )
    }

    status = 404
    await assert.rejects(
      listsApi.update(list.id, { name: 'Outra' }),
      /Lista ou produto não encontrado/,
    )
    status = 204
    assert.equal(await listsApi.removeItem(list.id, 'item-id'), undefined)
    assert.equal(calls.at(-1)?.options?.method, 'DELETE')
    assert.equal(calls.at(-1)?.options?.body, undefined)
    assert.equal(
      (calls.at(-1)?.options?.headers as Record<string, string>)['Content-Type'],
      undefined,
    )
    assert.equal(
      (calls.at(-1)?.options?.headers as Record<string, string>)['X-Requested-With'],
      'Listahub',
    )
    assert.equal(await listsApi.remove(list.id), undefined)
    assert.equal(
      (calls.at(-1)?.options?.headers as Record<string, string>)['Content-Type'],
      undefined,
    )
  } finally {
    globalThis.fetch = original
  }
})
