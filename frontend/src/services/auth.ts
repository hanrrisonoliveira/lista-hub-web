import { apiRequest } from './api.ts'

export { ApiError as AuthError } from './api.ts'

export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
}

async function request(path: string, body?: object): Promise<AuthUser | null> {
  const data = await apiRequest<{ user: AuthUser } | undefined>(`auth/${path}`, body ? 'POST' : 'GET', body)

  return data?.user ?? null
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
