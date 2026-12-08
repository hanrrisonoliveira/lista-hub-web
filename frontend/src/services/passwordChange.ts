export function validatePasswordChange(currentPassword: string, password: string, confirmation: string) {
  if (!currentPassword) return { field: 'currentPassword', message: 'Preencha o campo senha atual.' } as const
  if (!password) return { field: 'password', message: 'Preencha o campo nova senha.' } as const
  if (!confirmation) return { field: 'confirmation', message: 'Confirme a nova senha.' } as const
  if (password !== confirmation) return { field: 'confirmation', message: 'As senhas não coincidem. Confira a confirmação.' } as const
  if (password.length < 8 || password.length > 64) return { field: 'password', message: 'A nova senha deve ter de 8 a 64 caracteres.' } as const
  if (currentPassword === password) return { field: 'password', message: 'Escolha uma senha diferente da atual.' } as const

  return null
}
