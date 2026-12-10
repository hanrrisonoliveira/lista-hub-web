import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Share previews need absolute URLs. Vercel exposes the production domain at
// build time; elsewhere set SITE_URL (for example https://listahub.com.br).
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL
const siteUrl = (process.env.SITE_URL ?? (vercelDomain ? `https://${vercelDomain}` : 'http://localhost:5173')).replace(/\/$/, '')

function siteUrlPlugin(): Plugin {
  return {
    name: 'site-url',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl),
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), siteUrlPlugin()],
  server: {
    port: 5173,
    strictPort: true,
    watch: { usePolling: true },
    proxy: {
      '/api': { target: process.env.API_PROXY_TARGET ?? 'http://localhost:3000' },
    },
  },
})
