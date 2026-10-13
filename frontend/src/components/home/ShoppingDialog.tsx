import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../Icon'
import { MoneyInput } from '../MoneyInput'
import { CategoryField } from '../CategoryField'
import { BrandFields } from '../BrandFields'
import { resolveProductBrands } from '../../services/brandStorage'

export type DialogMode = 'item' | 'list' | 'budget' | 'rename-item'

interface ShoppingDialogProps {
  mode: DialogMode | null
  budget: number
  itemName?: string
  categories: string[]
  categoriesSaved: boolean
  brands: string[]
  brandsSaved: boolean
  onClose: () => void
  onSubmit: (data: FormData) => void
}

export function ShoppingDialog({
  mode,
  budget,
  itemName,
  categories,
  categoriesSaved,
  brands,
  brandsSaved,
  onClose,
  onSubmit,
}: ShoppingDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [lastMode, setLastMode] = useState<DialogMode | null>(mode)
  const [openVersion, setOpenVersion] = useState(0)
  const [brandError, setBrandError] = useState('')
  const contentMode = mode ?? lastMode
  useEffect(() => {
    if (mode) {
      setBrandError('')
      setLastMode(mode)
      setOpenVersion((version) => version + 1)
    }
    if (mode && !dialog.current?.open) dialog.current?.showModal()
    if (!mode && dialog.current?.open) dialog.current.close()
  }, [mode])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (contentMode === 'item') {
      try {
        const selected = resolveProductBrands(data, brands)
        data.set('brand', selected.brand ?? '')
        data.set('alternativeBrand', selected.alternativeBrand ?? '')
      } catch (error) {
        setBrandError(error instanceof Error ? error.message : 'Verifique as marcas selecionadas.')
        return
      }
    }
    onSubmit(data)
    onClose()
  }

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className={`animated-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50 ${contentMode === 'item' ? 'max-w-2xl' : 'max-w-md'}`}
    >
      {contentMode && (
        <form
          key={`${contentMode}-${openVersion}`}
          onSubmit={submit}
          autoComplete="off"
          className={contentMode === 'item' ? 'grid gap-5 sm:grid-cols-2' : 'space-y-5'}
        >
          <div className="flex items-center justify-between gap-4 sm:col-span-2">
            <h2 id="dialog-title" className="text-xl font-bold">
              {contentMode === 'item'
                ? 'Adicionar produto'
                : contentMode === 'rename-item'
                  ? 'Editar nome do produto'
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
              {contentMode === 'item' || contentMode === 'rename-item'
                ? 'Nome do produto'
                : 'Nome da lista'}
              <input
                autoFocus
                className="field mt-2"
                name="name"
                defaultValue={contentMode === 'rename-item' ? itemName : undefined}
                required
                maxLength={80}
                pattern=".*\S.*"
                placeholder={
                  contentMode === 'item' || contentMode === 'rename-item'
                    ? 'Ex.: Arroz'
                    : 'Ex.: Compras do mês'
                }
              />
            </label>
          )}
          {contentMode === 'item' && (
            <CategoryField categories={categories} saved={categoriesSaved} />
          )}
          {contentMode === 'item' && (
            <div className="sm:col-span-2">
              <BrandFields brands={brands} saved={brandsSaved} twoColumns />
            </div>
          )}
          {contentMode === 'item' && (
            <div className="grid grid-cols-2 gap-4 sm:col-span-2">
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
          {brandError && (
            <p role="alert" className="text-sm text-red-700 sm:col-span-2">
              {brandError}
            </p>
          )}
          <button className="primary-button w-full sm:col-span-2" type="submit">
            {contentMode === 'item'
              ? 'Adicionar à lista'
              : contentMode === 'rename-item'
                ? 'Salvar nome'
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
