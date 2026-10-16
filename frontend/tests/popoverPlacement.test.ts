import assert from 'node:assert/strict'
import { test } from 'node:test'
import { popoverPlacement } from '../src/services/popoverPlacement.ts'

const tablet = { left: 0, top: 0, width: 768, height: 1024 }
const field = { left: 184, top: 420, bottom: 470, width: 400 }

test('mantém o painel abaixo quando há espaço para as opções, mesmo sem 240px livres', () => {
  const result = popoverPlacement(field, { ...tablet, height: 640 }, 210)

  assert.equal(result.top, field.bottom + 8)
  assert.equal(result.maxHeight, 154)
})

test('teclado e deslocamento visual do iPad limitam o painel ao trecho visível', () => {
  const viewport = { ...tablet, top: 300, height: 400 }

  for (const top of [220, 420, 610, 740, 1000]) {
    const anchor = { ...field, top, bottom: top + 50 }
    const result = popoverPlacement(anchor, viewport, 210)
    const height = Math.min(210, result.maxHeight)

    assert.ok(result.top >= viewport.top + 8)
    assert.ok(result.top + height <= viewport.top + viewport.height - 8)
    assert.ok(result.maxHeight <= viewport.height - 16)
    assert.ok(result.maxHeight >= 0)
  }
})

test('recalcula ao abrir e fechar o teclado sem esconder as categorias acima da tela', () => {
  const full = popoverPlacement(field, tablet, 210)
  const keyboard = popoverPlacement(field, { ...tablet, top: 250, height: 320 }, 210)

  assert.equal(full.top, 478)
  assert.equal(keyboard.top, 258)
  assert.equal(keyboard.maxHeight, 154)
  assert.deepEqual(popoverPlacement(field, tablet, 210), full)
})

test('zoom, rotação e textos altos respeitam as bordas visíveis', () => {
  const viewport = { left: 120, top: 160, width: 320, height: 240 }
  const result = popoverPlacement(field, viewport, 800)

  assert.equal(result.width, 304)
  assert.equal(result.left, 128)
  assert.ok(result.top >= 168)
  assert.ok(result.top + result.maxHeight <= 392)
})
