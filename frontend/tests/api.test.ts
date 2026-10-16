import assert from 'node:assert/strict'
import { test } from 'node:test'
import { apiRequest, ApiError } from '../src/services/api.ts'

test('falhas HTML do proxy preservam o status sem expor a resposta bruta', async () => {
  const original = globalThis.fetch

  globalThis.fetch = async () => new Response('<html>private-provider-diagnostic</html>', { status: 502 })

  try {
    await assert.rejects(apiRequest('lists'), (error: unknown) => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, 502)
      assert.doesNotMatch(error.message, /private-provider|html|JSON|Unexpected/)

      return true
    })
  } finally {
    globalThis.fetch = original
  }
})

test('respostas inválidas não confirmam gravações e requisições possuem timeout', async () => {
  const original = globalThis.fetch

  globalThis.fetch = async (_url, init) => {
    assert.ok(init?.signal instanceof AbortSignal)
    assert.equal(init.credentials, 'include')
    assert.equal((init.headers as Record<string, string>)['X-Requested-With'], 'Listahub')

    return new Response('invalid', { status: 200 })
  }

  try {
    await assert.rejects(apiRequest('lists', 'POST', { name: 'Teste' }),
      (error: unknown) => error instanceof ApiError && error.code === 'INVALID_RESPONSE')
  } finally {
    globalThis.fetch = original
  }
})
