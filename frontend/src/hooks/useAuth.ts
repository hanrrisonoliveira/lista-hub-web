import { useEffect, useRef, useState } from 'react'
import { auth, AuthError, type AuthUser } from '../services/auth'
import { clearOfflineData } from '../services/offlineData'

export function useAuth(checkSession = true) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const sessionChecked = useRef(false)

  useEffect(() => {
    if (!checkSession || sessionChecked.current) return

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
        if (active) {
          sessionChecked.current = true
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [checkSession, retry])

  async function signIn(email: string, password: string, name?: string) {
    await clearOfflineData()
    const user =
      name === undefined
        ? await auth.login(email, password)
        : await auth.register(name, email, password)

    sessionChecked.current = true
    setUser(user)
    setLoading(false)
    setError('')
  }

  async function signOut() {
    await auth.logout()
    await clearOfflineData()
    sessionChecked.current = true
    setUser(null)
  }

  function reload() {
    sessionChecked.current = false
    setRetry((value) => value + 1)
  }

  return { user, loading: checkSession && loading, error, signIn, signOut, reload }
}
