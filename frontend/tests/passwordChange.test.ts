import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validatePasswordChange } from '../src/services/passwordChange.ts'

test('confirmação diferente informa erro mesmo quando tem menos de oito caracteres', () => {
  for (const confirmation of ['outra senha segura', 'curta']) {
    const error = validatePasswordChange('senha atual', 'nova senha segura', confirmation)

    assert.equal(error?.field, 'confirmation')
    assert.equal(error?.message, 'As senhas não coincidem. Confira a confirmação.')
  }
})

test('valida campos obrigatórios, tamanho e reutilização sem alterar espaços da senha', () => {
  assert.equal(validatePasswordChange('', 'nova senha segura', 'nova senha segura')?.field, 'currentPassword')
  assert.equal(validatePasswordChange('senha atual', '', '')?.field, 'password')
  assert.equal(validatePasswordChange('senha atual', 'nova senha segura', '')?.field, 'confirmation')
  for (const password of ['curta', 'x'.repeat(65)])
    assert.equal(validatePasswordChange('senha atual', password, password)?.message, 'A nova senha deve ter de 8 a 64 caracteres.')
  assert.equal(validatePasswordChange('senha atual', 'senha atual', 'senha atual')?.message, 'Escolha uma senha diferente da atual.')
  assert.equal(validatePasswordChange('senha atual', '  nova senha  ', '  nova senha  '), null)
  assert.equal(validatePasswordChange('senha atual', '  nova senha  ', 'nova senha')?.field, 'confirmation')
})
