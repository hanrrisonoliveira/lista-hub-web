import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Icon } from '../Icon'
import { MoneyInput } from '../MoneyInput'
import { CategoryField } from '../CategoryField'
import { ListTypeField } from '../ListTypeField'
import { ListCategoryField } from '../ListCategoryField'
import { BrandFields } from '../BrandFields'
import { NoteField } from '../NoteField'
import { resolveProductBrands } from '../../services/brandNames'
import { listTypeInfo } from '../../services/listTypes'
import type { ListType, ShoppingItem } from '../../types/shopping'
import { purchasedQuantity } from '../../services/purchaseQuantity'

export type DialogMode = 'item' | 'list' | 'budget' | 'rename-item' | 'edit-item' | 'rename-list' | 'purchase'

interface ShoppingDialogProps {
  mode: DialogMode | null
  budget: number
  itemName?: string
  item?: ShoppingItem
  listName?: string
  listType?: ListType
  listCategory?: string
  listCategories: string[]
  categories: string[]
  categoriesSaved: boolean
  brands: string[]
  brandsSaved: boolean
  onClose: () => void
  onSubmit: (data: FormData) => Promise<void>
  busy: boolean
}

export function ShoppingDialog({
  mode,
  budget,
  itemName,
  item,
  listName,
  listType,
  listCategory,
  listCategories,
  categories,
  categoriesSaved,
  brands,
  brandsSaved,
  onClose,
  onSubmit,
  busy,
}: ShoppingDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [lastMode, setLastMode] = useState<DialogMode | null>(mode)
  const [openVersion, setOpenVersion] = useState(0)
  const [brandError, setBrandError] = useState('')
  const contentMode = mode ?? lastMode
  const info = listTypeInfo(listType)
  const isProduct = contentMode === 'item' || contentMode === 'edit-item'

  useEffect(() => {
    if (mode) {
      setBrandError('')
      setLastMode(mode)
      setOpenVersion((version) => version + 1)
    }

    if (mode && !dialog.current?.open) dialog.current?.showModal()
    if (!mode && dialog.current?.open) dialog.current.close()
  }, [mode])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)

    if (contentMode === 'item' || contentMode === 'edit-item') {
      try {
        const selected = resolveProductBrands(data, brands)

        data.set('brand', selected.brand ?? '')
        data.set('alternativeBrand', selected.alternativeBrand ?? '')
      } catch (error) {
        setBrandError(error instanceof Error ? error.message : 'Verifique as marcas selecionadas.')

        return
      }
    }

    try {
      await onSubmit(data)
      onClose()
    } catch (error) {
      setBrandError(error instanceof Error ? error.message : 'Não foi possível salvar.')
    }
  }

  return (
    <dialog
      ref={dialog}
      onCancel={(event) => {
        if (busy) event.preventDefault()
        else onClose()
      }}
      onClose={onClose}
      aria-labelledby="dialog-title"
      className={`animated-dialog m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50 ${isProduct ? 'max-w-2xl' : 'max-w-md'}`}
    >
      {contentMode && (
        <form
          key={`${contentMode}-${openVersion}`}
          onSubmit={submit}
          autoComplete="off"
          aria-busy={busy}
        >
          <fieldset disabled={busy} className={`min-w-0 border-0 p-0 ${isProduct ? 'grid gap-5 sm:grid-cols-2' : 'space-y-5'}`}>
            <div className="flex items-center justify-between gap-4 sm:col-span-2">
              <h2 id="dialog-title" className="text-xl font-bold">
                {contentMode === 'item' || contentMode === 'edit-item'
                  ? contentMode === 'item'
                    ? `Adicionar ${info.item}`
                    : `Editar ${info.item}`
                  : contentMode === 'rename-list'
                    ? 'Editar lista'
                    : contentMode === 'rename-item'
                      ? `Editar nome do ${info.item}`
                      : contentMode === 'list'
                        ? 'Criar nova lista'
                        : contentMode === 'purchase'
                          ? 'Quantidade comprada'
                          : 'Definir orçamento'}
              </h2>
              <button
                type="button"
                className="icon-button"
                aria-label="Fechar janela"
                disabled={busy}
                onClick={onClose}
              >
                <Icon name="close" />
              </button>
            </div>
            {contentMode !== 'budget' && contentMode !== 'purchase' && (
              <label className="block text-sm font-semibold">
                {contentMode === 'item' ||
                contentMode === 'rename-item' ||
                contentMode === 'edit-item'
                  ? `Nome do ${info.item}`
                  : 'Nome da lista'}
                <input
                  autoFocus
                  className="field mt-2"
                  name="name"
                  defaultValue={
                    contentMode === 'edit-item'
                      ? item?.name
                      : contentMode === 'rename-list'
                        ? listName
                        : contentMode === 'rename-item'
                          ? itemName
                          : undefined
                  }
                  required
                  maxLength={80}
                  pattern=".*\S.*"
                  placeholder={
                    contentMode === 'item' || contentMode === 'rename-item'
                      ? info.itemExample
                      : 'Ex.: Compras do mês ou Viagem'
                  }
                />
              </label>
            )}
            {contentMode === 'list' && <ListTypeField legend="Tipo da lista" />}
            {(contentMode === 'list' || contentMode === 'rename-list') && (
              <ListCategoryField
                categories={listCategories}
                defaultValue={contentMode === 'rename-list' ? listCategory : undefined}
              />
            )}
            {isProduct && <NoteField defaultValue={item?.note} placeholder={info.noteExample} />}
            {isProduct && (
              <CategoryField
                categories={categories}
                saved={categoriesSaved}
                defaultValue={item?.category}
                placeholder={info.categoryExample}
              />
            )}
            {isProduct && info.hasPrices && (
              <div className="sm:col-span-2">
                <BrandFields
                  brands={brands}
                  saved={brandsSaved}
                  brand={item?.brand}
                  alternativeBrand={item?.alternativeBrand}
                  twoColumns={info.hasAlternativeBrand}
                  withAlternative={info.hasAlternativeBrand}
                />
              </div>
            )}
            {isProduct && info.hasPrices && (
              <div className="grid grid-cols-2 gap-4 sm:col-span-2">
                <label className="text-sm font-semibold">
                  Quantidade planejada
                  <input
                    className="field mt-2"
                    type="number"
                    name="quantity"
                    min="1"
                    max="999"
                    step="1"
                    defaultValue={item?.quantity ?? 1}
                    required
                  />
                </label>
                <MoneyInput
                  name="price"
                  label="Preço unitário (R$)"
                  defaultValue={item?.price ?? 0}
                />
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
            {contentMode === 'purchase' && item && (
              <div>
                <p className="mb-4 [overflow-wrap:anywhere] text-sm text-slate-600">
                  {item.name} · Planejado: {item.quantity.toLocaleString('pt-BR')} un.
                </p>
                <label className="block text-sm font-semibold">
                  Quantas unidades você comprou?
                  <input
                    autoFocus
                    className="field mt-2"
                    type="number"
                    name="purchasedQuantity"
                    min="0"
                    max="999"
                    step="1"
                    defaultValue={purchasedQuantity(item)}
                    aria-describedby="purchase-help"
                    required
                  />
                </label>
                <p id="purchase-help" className="mt-2 text-xs leading-5 text-slate-600">
                  Informe o total levado, mesmo que seja menor ou maior que o planejado.
                  Use zero para remover este produto do carrinho.
                </p>
              </div>
            )}
            {brandError && (
              <p role="alert" className="text-sm text-red-700 sm:col-span-2">
                {brandError}
              </p>
            )}
            <button
              disabled={busy}
              className="primary-button w-full sm:col-span-2 disabled:opacity-60"
              type="submit"
            >
              {busy ? 'Salvando…' : contentMode === 'edit-item' || contentMode === 'rename-list' || contentMode === 'purchase'
                ? 'Salvar alterações'
                : contentMode === 'item'
                  ? 'Adicionar à lista'
                  : contentMode === 'rename-item'
                    ? 'Salvar nome'
                    : contentMode === 'list'
                      ? 'Criar lista'
                      : 'Salvar orçamento'}
              <Icon name="check" />
            </button>
          </fieldset>
        </form>
      )}
    </dialog>
  )
}
