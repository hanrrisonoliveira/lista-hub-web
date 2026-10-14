import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { BrowserRouter, matchRoutes } from 'react-router-dom'
import App from './App'
import { sanitizeAnalyticsEvent } from './services/analytics'
import { parseRecoveryRoute } from './services/passwordRecovery'
import { homeRoutes } from './services/homeRoutes'
import './styles/global.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Elemento raiz da aplicação não encontrado.')
}

// Preserve links sent before BrowserRouter was introduced.
const legacyRecovery = parseRecoveryRoute(window.location.hash)
const legacyPath = window.location.hash.slice(1)

if (legacyRecovery) {
  const path = legacyRecovery.kind === 'forgot' ? '/recuperar-senha' : '/redefinir-senha'
  const fragment = legacyRecovery.token ? `#token=${legacyRecovery.token}` : ''

  window.history.replaceState(null, '', `${path}${fragment}`)
} else if (legacyPath.startsWith('/') && matchRoutes([...homeRoutes], legacyPath)) {
  window.history.replaceState(null, '', legacyPath)
}

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Analytics beforeSend={sanitizeAnalyticsEvent} />
    </BrowserRouter>
  </StrictMode>,
)
