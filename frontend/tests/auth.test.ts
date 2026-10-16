import assert from 'node:assert/strict'
import { test } from 'node:test'
import { auth, AuthError } from '../src/services/auth.ts'

test('consultas simultâneas de sessão fazem um único GET /me sem guardar a resposta', async () => {
  const originalFetch = globalThis.fetch
  const user = { id: 'user-id', name: 'Maria', email: 'maria@example.com', createdAt: '2026-10-13' }
  const calls: string[] = []
  let respond!: (response: Response) => void

  globalThis.fetch = (url) => {
    calls.push(String(url))

    return new Promise<Response>((resolve) => { respond = resolve })
  }

  try {
    const first = auth.me()
    const second = auth.me()

    assert.deepEqual(calls, ['/api/auth/me'])
    respond(new Response(JSON.stringify({ user })))
    assert.deepEqual(await Promise.all([first, second]), [user, user])

    const next = auth.me()

    assert.deepEqual(calls, ['/api/auth/me', '/api/auth/me'])
    respond(new Response(JSON.stringify({ user: { ...user, name: 'Ana' } })))
    assert.equal((await next)?.name, 'Ana')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('falhas simultâneas em /me são compartilhadas e permitem uma nova tentativa', async () => {
  const originalFetch = globalThis.fetch
  let calls = 0

  globalThis.fetch = async () => {
    calls += 1

    if (calls === 1) return new Response(JSON.stringify({ error: { message: 'Sessão expirada.' } }), { status: 401 })

    throw new TypeError('Failed to fetch')
  }

  try {
    const unauthorized = await Promise.allSettled([auth.me(), auth.me()])

    assert.equal(calls, 1)

    for (const result of unauthorized) {
      assert.equal(result.status, 'rejected')

      if (result.status === 'rejected') {
        assert.ok(result.reason instanceof AuthError)
        assert.equal(result.reason.status, 401)
      }
    }

    const networkFailure = await Promise.allSettled([auth.me(), auth.me()])

    assert.equal(calls, 2)
    assert.ok(networkFailure.every((result) => result.status === 'rejected' && result.reason instanceof TypeError))
    await assert.rejects(auth.me(), TypeError)
    assert.equal(calls, 3)
  } finally {
    globalThis.fetch = originalFetch
  }
})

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
