import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import { BrowserRouter, matchRoutes } from 'react-router-dom'
import App from './App'
import { sanitizeAnalyticsEvent } from './services/analytics'
import { parseRecoveryRoute } from './services/passwordRecovery'
import { homeRoutes } from './services/homeRoutes'
import { registerServiceWorker } from './services/offlineData'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/plus-jakarta-sans/wght.css'
import './styles/global.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Elemento raiz da aplicação não encontrado.')
}

// Brands, categories and the monthly template now live on the server. Remove
// the copies older versions kept in this browser, even after logout.
try {
  for (const key of ['listahub.brands.v1', 'listahub.categories.v1', 'listahub.monthly-template.v1'])
    localStorage.removeItem(key)
} catch {
  // Storage may be blocked; there is nothing to clean up then.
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

registerServiceWorker()

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Analytics beforeSend={sanitizeAnalyticsEvent} />
    </BrowserRouter>
  </StrictMode>,
)
