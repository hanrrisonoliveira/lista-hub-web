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
    <>
      <div className="flex flex-wrap items-center justify-end gap-3 border-b border-slate-200 bg-white px-5 py-2 text-sm">
        <span className="max-w-64 truncate">Olá, {user.name}</span>
        <button
          disabled={leaving}
          onClick={logout}
          className="rounded-lg px-3 py-2 font-semibold text-sage-700 hover:bg-sage-50"
        >
          {leaving ? 'Saindo…' : 'Sair'}
        </button>
        {logoutError && (
          <p role="alert" className="text-red-700">
            {logoutError}
          </p>
        )}
      </div>
      <HomeScreen key={user.id} />
    </>
  )
}
