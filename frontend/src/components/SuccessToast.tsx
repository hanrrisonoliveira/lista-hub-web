import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from './Icon'

interface SuccessToastProps {
  message: string
  onDismiss: () => void
}

export function SuccessToast({ message, onDismiss }: SuccessToastProps) {
  const [paused, setPaused] = useState(false)
  const [displayMessage, setDisplayMessage] = useState(message)

  if (message && message !== displayMessage) setDisplayMessage(message)

  useEffect(() => {
    if (!message || paused) return
    const timeout = window.setTimeout(onDismiss, 3000)

    return () => window.clearTimeout(timeout)
  }, [message, onDismiss, paused])

  return createPortal(
    <div className="pointer-events-none fixed right-[env(safe-area-inset-right,0px)] top-[calc(4.25rem+env(safe-area-inset-top,0px))] z-40 w-full max-w-[30rem] overflow-hidden p-4 sm:right-2 lg:top-20">
      <div role="status" aria-atomic="true" className="sr-only">{message}</div>
      <div
        className={`success-toast ${message ? 'is-visible' : ''} pointer-events-auto w-full items-center gap-3 rounded-2xl border border-green-200 bg-green-100 p-3 text-green-900 shadow-lg`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-green-200 text-green-800" aria-hidden="true">
          <Icon name="check" />
        </span>
        <p className="min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">{displayMessage}</p>
        <button type="button" className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-green-900 hover:bg-green-200 focus-visible:outline-green-700" aria-label="Fechar mensagem de sucesso" onClick={() => {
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
