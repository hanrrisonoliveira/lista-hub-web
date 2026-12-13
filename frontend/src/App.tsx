import { Suspense, lazy, useEffect, useState } from 'react'
import { Navigate, Route, Routes, matchPath, matchRoutes, useLocation, useNavigate } from 'react-router-dom'
import { LoginScreen } from './screens/LoginScreen'
import { useAuth } from './hooks/useAuth'
import { homeRoutes, legacyHistoryPath } from './services/homeRoutes'
import { recoveryToken } from './services/passwordRecovery'

const HomeScreen = lazy(() => import('./screens/HomeScreen').then((m) => ({ default: m.HomeScreen })))
const LandingScreen = lazy(() => import('./screens/LandingScreen').then((m) => ({ default: m.LandingScreen })))
const PrivacyScreen = lazy(() => import('./screens/PrivacyScreen').then((m) => ({ default: m.PrivacyScreen })))
const PasswordRecoveryScreen = lazy(() => import('./screens/PasswordRecoveryScreen').then((m) => ({ default: m.PasswordRecoveryScreen })))

function RecoveryPage({ kind, onBack }: { kind: 'forgot' | 'reset'; onBack: () => void }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [token] = useState(() => kind === 'reset' ? recoveryToken(location.hash) : null)

  useEffect(() => {
    // Keep the token only in memory, never in history state or server URLs.
    if (location.hash || location.search)
      void navigate(location.pathname, { replace: true, state: null })
  }, [location.hash, location.search, location.pathname, navigate])

  return <PasswordRecoveryScreen route={{ kind, token }} onBack={onBack} />
}

export default function App() {
  const location = useLocation()
  const publicPage = ['/login', '/recuperar-senha', '/redefinir-senha', '/privacidade'].some((path) => matchPath(path, location.pathname))
  const { user, loading, error, signIn, signOut, reload } = useAuth(!publicPage)
  const navigate = useNavigate()
  const [leaving, setLeaving] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function login(email: string, password: string, name?: string) {
    await signIn(email, password, name)
    const from = (location.state as { from?: unknown } | null)?.from
    const destination = typeof from === 'string' && matchRoutes([...homeRoutes], from) ? from : '/visao-geral'

    await navigate(destination, { replace: true, state: null })
  }

  async function logout() {
    setLeaving(true)
    setLogoutError('')

    try {
      await signOut()
      await navigate('/login', { replace: true, state: null })
    } catch {
      setLogoutError('Não foi possível sair. Tente novamente.')
    } finally {
      setLeaving(false)
    }
  }

  function backFromRecovery() {
    void navigate('/login', { replace: true, state: null })
  }

  const loadingPage = (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-3" role="status">
      <span
        className="size-8 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
        aria-hidden="true"
      />
      <span>Carregando…</span>
    </main>
  )
  const accountStatus = loading ? loadingPage : error ? (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6">
      <p role="alert">{error}</p>
      <button className="primary-button" onClick={reload}>Tentar novamente</button>
    </main>
  ) : null
  const home = accountStatus ?? (user ? (
    <HomeScreen key={user.id} user={user} onSignOut={logout} leaving={leaving} logoutError={logoutError} />
  ) : <Navigate to="/login" replace state={{ from: location.pathname }} />)
  const historyPath = location.pathname === '/visao-geral' ? legacyHistoryPath(location.search) : null

  return (
    <Suspense fallback={loadingPage}>
      <Routes>
        {/* Visitors see the public page right away; signed-in people go to their lists. */}
        <Route path="/" element={user ? <Navigate to="/visao-geral" replace /> : <LandingScreen />} />
        <Route path="/privacidade" element={<PrivacyScreen />} />
        <Route path="/login" element={user ? <Navigate to="/visao-geral" replace /> : <LoginScreen onSignIn={login} />} />
        <Route path="/recuperar-senha" element={<RecoveryPage key="forgot" kind="forgot" onBack={backFromRecovery} />} />
        <Route path="/redefinir-senha" element={<RecoveryPage key="reset" kind="reset" onBack={backFromRecovery} />} />
        {homeRoutes.map((route) => <Route key={route.path} path={route.path} element={route.view === 'dashboard' && historyPath ? <Navigate to={historyPath} replace /> : home} />)}
        {/* Links salvos de quando havia um único modelo. */}
        <Route path="/modelo-mensal" element={<Navigate to="/modelos" replace />} />
        <Route path="*" element={<Navigate to="/visao-geral" replace />} />
      </Routes>
    </Suspense>
  )
}
