// Lista Hub service worker: keeps the app and the last loaded data available
// without a connection. Writes always go to the network.
const shellCache = 'listahub-shell-v1'
const dataCache = 'listahub-data-v1'
const shell = ['/', '/manifest.webmanifest', '/icon.svg', '/icon-192.png']

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(shellCache).then((cache) => cache.addAll(shell)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => ![shellCache, dataCache].includes(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

// Network first; the saved copy is used only when the network fails.
async function networkFirst(request, cacheName, fallbackUrl) {
  try {
    const response = await fetch(request)

    if (response.ok) {
      const copy = response.clone()

      void caches.open(cacheName).then((cache) => cache.put(request, copy))
    } else if (response.status === 401 && cacheName === dataCache) {
      // Session ended: never keep showing this account's data.
      void caches.delete(dataCache)
    }

    return response
  } catch (error) {
    const cached = await caches.match(request, { cacheName }) ?? (fallbackUrl && await caches.match(fallbackUrl, { cacheName }))

    if (cached) return cached
    throw error
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  if (request.method !== 'GET' || url.origin !== self.location.origin) return

  if (url.pathname.startsWith('/api/')) {
    // Recovery and internal routes are never stored.
    if (url.pathname.startsWith('/api/internal/') || (url.pathname.startsWith('/api/auth/') && url.pathname !== '/api/auth/me')) return
    event.respondWith(networkFirst(request, dataCache))

    return
  }

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, shellCache, '/'))

    return
  }

  if (url.pathname.startsWith('/assets/') || shell.includes(url.pathname) || url.pathname.endsWith('.png'))
    event.respondWith(networkFirst(request, shellCache))
})
