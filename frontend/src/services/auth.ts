export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
}

export class AuthError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request(path: string, body?: object): Promise<AuthUser | null> {
  const response = await fetch(`/api/auth/${path}`, {
    method: body ? 'POST' : 'GET',
    credentials: 'include',
    signal: AbortSignal.timeout(15000),
    headers: body
      ? { 'Content-Type': 'application/json', 'X-Requested-With': 'Listahub' }
      : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (response.status === 204) return null
  const data = await response.json()

  if (!response.ok)
    throw new AuthError(
      data.error?.message ?? 'Não foi possível concluir a solicitação.',
      response.status,
    )

  return data.user as AuthUser
}

let pendingSession: Promise<AuthUser | null> | null = null

export const auth = {
  me: () => {
    // StrictMode and concurrent consumers share only the request in progress.
    pendingSession ??= request('me').finally(() => {
      pendingSession = null
    })

    return pendingSession
  },
  login: (email: string, password: string) => request('login', { email, password }),
  register: (name: string, email: string, password: string) =>
    request('register', { name, email, password }),
  logout: () => request('logout', {}),
  changePassword: (currentPassword: string, password: string) =>
    request('change-password', { currentPassword, password }),
}
