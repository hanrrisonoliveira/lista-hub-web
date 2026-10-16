import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

interface ToastProps {
  message: string
  onDismiss: () => void
  variant?: 'success' | 'error'
  action?: { href: string; label: string }
}

export function Toast({ message, onDismiss, variant = 'success', action }: ToastProps) {
  const [paused, setPaused] = useState(false)
  const [displayMessage, setDisplayMessage] = useState(message)

  if (message && message !== displayMessage) setDisplayMessage(message)

  useEffect(() => {
    if (!message || paused || action) return
    const timeout = window.setTimeout(onDismiss, variant === 'error' ? 6000 : 3000)

    return () => window.clearTimeout(timeout)
  }, [message, onDismiss, paused, variant, action])

  return createPortal(
    <div className="pointer-events-none fixed right-[env(safe-area-inset-right,0px)] top-[calc(4.25rem+env(safe-area-inset-top,0px))] z-40 w-full max-w-[30rem] overflow-hidden p-4 sm:right-2 lg:top-20">
      <div role={variant === 'error' ? 'alert' : 'status'} aria-atomic="true" className="sr-only">{message}</div>
      <div
        className={`success-toast ${message ? 'is-visible' : ''} pointer-events-auto w-full items-center gap-3 rounded-2xl border p-3 shadow-lg ${variant === 'error' ? 'border-red-200 bg-red-100 text-red-900' : 'border-green-200 bg-green-100 text-green-900'}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${variant === 'error' ? 'bg-red-200 text-red-800' : 'bg-green-200 text-green-800'}`} aria-hidden="true">
          <Icon name={variant === 'error' ? 'warning' : 'check'} />
        </span>
        <div className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">
          <p>{displayMessage}</p>
          {action && <a href={action.href} className="mt-1 inline-flex min-h-11 items-center underline underline-offset-4">{action.label}</a>}
        </div>
        <button type="button" className={`inline-flex size-11 shrink-0 items-center justify-center rounded-xl ${variant === 'error' ? 'text-red-900 hover:bg-red-200 focus-visible:outline-red-700' : 'text-green-900 hover:bg-green-200 focus-visible:outline-green-700'}`} aria-label="Fechar mensagem" onClick={() => {
          setPaused(false)
          onDismiss()
        }}>
          <Icon name="close" />
        </button>
      </div>
    </div>,
    document.body,
  )
}
