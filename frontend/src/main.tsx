import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import App from './App'
import { sanitizeAnalyticsEvent } from './services/analytics'
import './styles/global.css'

const root = document.getElementById('root')

if (!root) {
  throw new Error('Elemento raiz da aplicação não encontrado.')
}

createRoot(root).render(
  <StrictMode>
    <App />
    <Analytics beforeSend={sanitizeAnalyticsEvent} />
  </StrictMode>,
)
