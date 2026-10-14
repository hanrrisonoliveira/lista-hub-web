import assert from 'node:assert/strict'
import { test } from 'node:test'
import { sanitizeAnalyticsEvent } from '../src/services/analytics.ts'

test('analytics omite tokens e parâmetros das URLs de recuperação', () => {
  for (const type of ['pageview', 'event'] as const) {
    const event = {
      type,
      url: 'https://listahub.example/?email=pessoa%40example.com#/redefinir-senha?token=segredo',
    }

    assert.deepEqual(sanitizeAnalyticsEvent(event), { type, url: 'https://listahub.example/' })
    assert.ok(event.url.includes('segredo'))
  }
})

test('analytics preserva caminhos e descarta URLs inválidas', () => {
  assert.deepEqual(
    sanitizeAnalyticsEvent({ type: 'pageview', url: 'https://listahub.example/app' }),
    { type: 'pageview', url: 'https://listahub.example/app' },
  )
  assert.equal(sanitizeAnalyticsEvent({ type: 'pageview', url: 'URL inválida' }), null)
})
