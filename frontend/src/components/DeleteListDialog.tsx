import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from './Icon'
import type { ShoppingList } from '../types/shopping'

interface DeleteListDialogProps {
  list: ShoppingList | null
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteListDialog({ list, onCancel, onConfirm }: DeleteListDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [lastList, setLastList] = useState<ShoppingList | null>(list)
  const contentList = list ?? lastList

  useEffect(() => {
    if (list) setLastList(list)
    if (list && !dialog.current?.open) dialog.current?.showModal()
    if (!list && dialog.current?.open) dialog.current.close()
  }, [list])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
      onCancel={onCancel}
      onClose={onCancel}
      className="animated-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
    >
      {contentList && (
        <div className="space-y-5">
          <h2 id={`${id}-title`} className="text-xl font-bold">
            Excluir lista de compras?
          </h2>
          <p id={`${id}-description`} className="break-words text-sm leading-6 text-slate-600">
            A lista <strong className="text-slate-900">{contentList.name}</strong> e seus{' '}
            {contentList.items.length} produtos serão removidos. Esta ação não pode ser desfeita.
            Sua lista padrão mensal será preservada.
          </p>
          <div className="flex flex-wrap justify-end gap-3">
            <button
              autoFocus
              type="button"
              onClick={onCancel}
              className="min-h-11 rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                dialog.current?.close()
                onConfirm()
              }}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800"
            >
              <Icon name="trash" />
              Excluir lista
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
