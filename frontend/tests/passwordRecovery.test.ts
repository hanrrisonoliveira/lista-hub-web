import assert from 'node:assert/strict'
import { test } from 'node:test'
import { passwordRecovery, RecoveryError, parseRecoveryRoute, recoveryToken } from '../src/services/passwordRecovery.ts'

test('recuperação envia token no corpo com proteção de escrita e preserva erros', async () => {
  const original = globalThis.fetch
  const calls: { url: string; init?: RequestInit }[] = []
  let status = 202

  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init })

    return status === 204 ? new Response(null, { status }) : new Response(JSON.stringify(
      status === 202 ? { message: 'Verifique seu e-mail.' } : { error: { code: 'INVALID_RESET_TOKEN', message: 'Link expirado.' } },
    ), { status })
  }

  try {
    assert.deepEqual(await passwordRecovery.request(' user@example.com '), { message: 'Verifique seu e-mail.' })
    assert.equal(calls[0].url, '/api/auth/forgot-password')
    assert.equal(JSON.parse(String(calls[0].init?.body)).email, 'user@example.com')
    status = 204
    assert.equal(await passwordRecovery.reset('a'.repeat(43), '  senha sem trim  '), undefined)
    const call = calls[1]

    assert.equal(call.url, '/api/auth/reset-password')
    assert.equal(call.init?.method, 'POST')
    assert.equal(call.init?.credentials, 'include')
    assert.equal((call.init?.headers as Record<string, string>)['X-Requested-With'], 'Listahub')
    assert.equal(JSON.parse(String(call.init?.body)).password, '  senha sem trim  ')
    assert.ok(!call.url.includes('a'.repeat(43)))
    status = 400
    await assert.rejects(passwordRecovery.reset('a'.repeat(43), 'nova senha segura'),
      (error: unknown) => error instanceof RecoveryError && error.code === 'INVALID_RESET_TOKEN' && error.message === 'Link expirado.')
  } finally {
    globalThis.fetch = original
  }
})

test('links de recuperação funcionam sem roteador e rejeitam tokens malformados', () => {
  assert.equal(parseRecoveryRoute(''), null)
  assert.equal(parseRecoveryRoute('#/outra-pagina'), null)
  assert.deepEqual(parseRecoveryRoute('#/recuperar-senha'), { kind: 'forgot', token: null })
  assert.deepEqual(parseRecoveryRoute(`#/redefinir-senha?token=${'a'.repeat(43)}`), { kind: 'reset', token: 'a'.repeat(43) })
  assert.deepEqual(parseRecoveryRoute('#/redefinir-senha?token=invalid'), { kind: 'reset', token: null })
  assert.deepEqual(parseRecoveryRoute('#/redefinir-senha'), { kind: 'reset', token: null })
})

test('nova rota de recuperação lê o token do fragmento, sem incluí-lo no caminho ou query', () => {
  const url = new URL(`https://listahub.example/redefinir-senha#token=${'a'.repeat(43)}`)

  assert.equal(url.pathname, '/redefinir-senha')
  assert.equal(url.search, '')
  assert.equal(recoveryToken(url.hash), 'a'.repeat(43))
  assert.equal(recoveryToken('#token=invalid'), null)
  assert.equal(recoveryToken(''), null)
})
