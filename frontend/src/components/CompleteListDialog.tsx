import { useEffect, useId, useRef, useState } from 'react'
import type { ShoppingList } from '../types/shopping'
import { purchasedQuantity } from '../services/purchaseQuantity'

interface CompleteListDialogProps {
  list: ShoppingList
  busy: boolean
  onCancel: () => void
  onConfirm: () => Promise<void>
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function CompleteListDialog({ list, busy, onCancel, onConfirm }: CompleteListDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [error, setError] = useState('')
  const pending = list.items.filter((item) => !item.purchased).length
  const spent = list.items.reduce((sum, item) => sum + item.price * purchasedQuantity(item), 0)

  useEffect(() => {
    const element = dialog.current

    element?.showModal()

    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onCancel()
      }}
      className="animated-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
    >
      <h2 id={`${id}-title`} className="text-xl font-bold">Finalizar lista de compras?</h2>
      <p id={`${id}-description`} className="mt-4 break-words text-sm leading-6 text-slate-600">
        A lista <strong>{list.name}</strong> será finalizada com {pending} {pending === 1 ? 'produto pendente' : 'produtos pendentes'}.
        {' '}As quantidades compradas serão mantidas. Você poderá reabrir a lista para continuar ou arquivá-la para guardar o histórico.
      </p>
      <p className="mt-4 rounded-xl bg-brand-50 p-4 text-sm font-semibold text-brand-900">
        Total comprado: {currency.format(spent)}
      </p>
      {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button autoFocus type="button" className="secondary-button" disabled={busy} onClick={onCancel}>
          Continuar comprando
        </button>
        <button
          type="button"
          className="primary-button"
          disabled={busy}
          onClick={async () => {
            setError('')

            try {
              await onConfirm()
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Não foi possível finalizar a lista.')
            }
          }}
        >
          {busy ? 'Finalizando…' : 'Finalizar lista'}
        </button>
      </div>
    </dialog>
  )
}
