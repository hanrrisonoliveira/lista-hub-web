import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../Icon'
import { MoneyInput } from '../MoneyInput'
import { CategoryField } from '../CategoryField'

export type DialogMode = 'item' | 'list' | 'budget'

interface ShoppingDialogProps {
  mode: DialogMode | null
  budget: number
  categories: string[]
  categoriesSaved: boolean
  onClose: () => void
  onSubmit: (data: FormData) => void
}

export function ShoppingDialog({
  mode,
  budget,
  categories,
  categoriesSaved,
  onClose,
  onSubmit,
}: ShoppingDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [lastMode, setLastMode] = useState<DialogMode | null>(mode)
  const [openVersion, setOpenVersion] = useState(0)
  const contentMode = mode ?? lastMode
  useEffect(() => {
    if (mode) {
      setLastMode(mode)
      setOpenVersion((version) => version + 1)
    }
    if (mode && !dialog.current?.open) dialog.current?.showModal()
    if (!mode && dialog.current?.open) dialog.current.close()
  }, [mode])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(new FormData(event.currentTarget))
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className="animated-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50"
    >
      {contentMode && (
        <form
          key={`${contentMode}-${openVersion}`}
          onSubmit={submit}
          autoComplete="off"
          className="space-y-5"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 id="dialog-title" className="text-xl font-bold">
              {contentMode === 'item'
                ? 'Adicionar produto'
                : contentMode === 'list'
                  ? 'Criar nova lista'
                  : 'Definir orçamento'}
            </h2>
            <button
              type="button"
              className="icon-button"
              aria-label="Fechar janela"
              onClick={onClose}
            >
              <Icon name="close" />
            </button>
          </div>
          {contentMode !== 'budget' && (
            <label className="block text-sm font-semibold">
              {contentMode === 'item' ? 'Nome do produto' : 'Nome da lista'}
              <input
                autoFocus
                className="field mt-2"
                name="name"
                required
                maxLength={80}
                pattern=".*\S.*"
                placeholder={contentMode === 'item' ? 'Ex.: Arroz' : 'Ex.: Compras do mês'}
              />
            </label>
          )}
          {contentMode === 'item' && (
            <CategoryField categories={categories} saved={categoriesSaved} />
          )}
          {contentMode === 'item' && (
            <div className="grid grid-cols-2 gap-4">
              <label className="text-sm font-semibold">
                Quantidade
                <input
                  className="field mt-2"
                  type="number"
                  name="quantity"
                  min="1"
                  max="999"
                  step="1"
                  defaultValue="1"
                  required
                />
              </label>
              <MoneyInput name="price" label="Preço unitário (R$)" />
            </div>
          )}
          {contentMode === 'budget' && (
            <div>
              <MoneyInput
                name="budget"
                label="Limite de gastos (R$)"
                defaultValue={budget}
                autoFocus
              />
              <p className="mt-2 text-xs text-slate-600">
                Use zero para deixar a lista sem limite.
              </p>
            </div>
          )}
          <button className="primary-button w-full" type="submit">
            {contentMode === 'item'
              ? 'Adicionar à lista'
              : contentMode === 'list'
                ? 'Criar lista'
                : 'Salvar orçamento'}
            <Icon name="check" />
          </button>
        </form>
      )}
    </dialog>
  )
}
