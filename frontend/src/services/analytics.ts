import type { BeforeSendEvent } from '@vercel/analytics'

export function sanitizeAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    const url = new URL(event.url)

    // Recovery links can contain a token in the hash. Keep only the page URL.
    url.search = ''
    url.hash = ''

    return { ...event, url: url.toString() }
  } catch {
    return null
  }
}
