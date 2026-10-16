import { apiRequest } from './api.ts'

export { ApiError as RecoveryError } from './api.ts'

export const passwordRecovery = {
  request: (email: string) => apiRequest<{ message: string }>('auth/forgot-password', 'POST', { email: email.trim() }),
  reset: (token: string, password: string) => apiRequest<void>('auth/reset-password', 'POST', { token, password }),
}

export type RecoveryRoute = { kind: 'forgot' | 'reset'; token: string | null }

export function recoveryToken(hash: string): string | null {
  const token = new URLSearchParams(hash.replace(/^#/, '')).get('token')

  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null
}

export function parseRecoveryRoute(hash: string): RecoveryRoute | null {
  const [path, query = ''] = hash.replace(/^#/, '').split('?')

  if (path === '/recuperar-senha') return { kind: 'forgot', token: null }
  if (path !== '/redefinir-senha') return null

  return { kind: 'reset', token: recoveryToken(query) }
}
