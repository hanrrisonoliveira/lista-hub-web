import { HomeScreen } from './screens/HomeScreen'
import { LoginScreen } from './screens/LoginScreen'
import { useAuth } from './hooks/useAuth'
import { useState } from 'react'

export default function App() {
  const { user, loading, error, signIn, signOut, reload } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  if (loading)
    return (
      <main className="flex min-h-dvh items-center justify-center" role="status">
        Carregando sua conta…
      </main>
    )
  if (error)
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6">
        <p role="alert">{error}</p>
        <button className="primary-button" onClick={reload}>
          Tentar novamente
        </button>
      </main>
    )
  if (!user) return <LoginScreen onSignIn={signIn} />

  async function logout() {
    setLeaving(true)
    setLogoutError('')

    try {
      await signOut()
    } catch {
      setLogoutError('Não foi possível sair. Tente novamente.')
    } finally {
      setLeaving(false)
    }
  }

  return (
    <HomeScreen
      key={user.id}
      userName={user.name}
      onSignOut={logout}
      leaving={leaving}
      logoutError={logoutError}
    />
  )
}
