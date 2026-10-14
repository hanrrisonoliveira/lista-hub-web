export class RecoveryError extends Error {
  readonly code: string

  constructor(message: string, code: string) {
    super(message)
    this.code = code
  }
}

async function request(path: string, body: object) {
  const response = await fetch(`/api/auth/${path}`, {
    method: 'POST', credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'Listahub' },
    body: JSON.stringify(body),
  })

  if (response.status === 204) return
  const data = await response.json()

  if (!response.ok)
    throw new RecoveryError(data.error?.message ?? 'Não foi possível concluir. Tente novamente.', data.error?.code ?? 'UNKNOWN')

  return data as { message: string }
}

export const passwordRecovery = {
  request: (email: string) => request('forgot-password', { email: email.trim() }),
  reset: (token: string, password: string) => request('reset-password', { token, password }),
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
  const token = new URLSearchParams(query).get('token')

  return { kind: 'reset', token: token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null }
}
