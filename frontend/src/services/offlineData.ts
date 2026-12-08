// Must match dataCache in public/sw.js.
const dataCache = 'listahub-data-v1'

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js').catch(() => {
      // The app still works online without the offline copy.
    })
  })
}

/** Removes the data saved for offline use, so another account never sees it. */
export async function clearOfflineData() {
  if (typeof caches === 'undefined') return
  await caches.delete(dataCache).catch(() => false)
}
