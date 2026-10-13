import { useEffect, useState } from 'react'
import { auth, AuthError, type AuthUser } from '../services/auth'

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')
    auth
      .me()
      .then((user) => {
        if (active) setUser(user)
      })
      .catch((error: unknown) => {
        if (active && error instanceof AuthError && error.status === 401) setUser(null)
        if (active && !(error instanceof AuthError && error.status === 401))
          setError('Não foi possível conectar ao servidor. Tente novamente.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [retry])

  async function signIn(email: string, password: string, name?: string) {
    const user =
      name === undefined
        ? await auth.login(email, password)
        : await auth.register(name, email, password)

    setUser(user)
  }

  async function signOut() {
    await auth.logout()
    setUser(null)
  }

  return { user, loading, error, signIn, signOut, reload: () => setRetry((value) => value + 1) }
}
