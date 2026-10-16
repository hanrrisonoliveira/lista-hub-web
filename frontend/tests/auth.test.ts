import assert from 'node:assert/strict'
import { test } from 'node:test'
import { auth, AuthError } from '../src/services/auth.ts'

test('autenticação usa cookies, proteção nas escritas e preserva erros da API', async () => {
  const originalFetch = globalThis.fetch
  const user = { id: 'user-id', name: 'Maria', email: 'maria@example.com', createdAt: '2026-10-13' }
  const calls: { url: string; options?: RequestInit }[] = []
  let status = 200

  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options })

    return status === 204
      ? new Response(null, { status })
      : new Response(
        JSON.stringify(
          status === 401 ? { error: { message: 'E-mail ou senha inválidos.' } } : { user },
        ),
        { status },
      )
  }

  try {
    assert.deepEqual(await auth.me(), user)
    assert.equal(calls[0].options?.credentials, 'include')
    assert.equal(calls[0].options?.method, 'GET')
    await auth.login(user.email, 'senha segura de teste')
    assert.equal(calls[1].url, '/api/auth/login')
    assert.equal(calls[1].options?.method, 'POST')
    assert.equal(
      (calls[1].options?.headers as Record<string, string>)['X-Requested-With'],
      'Listahub',
    )
    assert.equal(JSON.parse(String(calls[1].options?.body)).password, 'senha segura de teste')
    await auth.register(user.name, user.email, 'senha segura de teste')
    assert.equal(calls[2].url, '/api/auth/register')
    assert.equal(JSON.parse(String(calls[2].options?.body)).name, user.name)
    status = 401
    await assert.rejects(
      auth.login(user.email, 'senha inválida'),
      (error: unknown) =>
        error instanceof AuthError &&
        error.status === 401 &&
        error.message === 'E-mail ou senha inválidos.',
    )
    status = 204
    assert.equal(await auth.logout(), null)
    assert.equal(calls.at(-1)?.url, '/api/auth/logout')
    status = 200
    assert.deepEqual(await auth.changePassword('senha atual', '  nova senha segura  '), user)
    const change = calls.at(-1)!

    assert.equal(change.url, '/api/auth/change-password')
    assert.equal(change.options?.method, 'POST')
    assert.equal(change.options?.credentials, 'include')
    assert.equal((change.options?.headers as Record<string, string>)['X-Requested-With'], 'Listahub')
    assert.deepEqual(JSON.parse(String(change.options?.body)), { currentPassword: 'senha atual', password: '  nova senha segura  ' })
  } finally {
    globalThis.fetch = originalFetch
  }
})
