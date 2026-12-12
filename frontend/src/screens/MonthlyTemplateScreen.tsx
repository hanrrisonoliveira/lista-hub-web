import { useRef, useState } from 'react'
import { MobileAddButton } from '../components/MobileAddButton'
import type { SubmitEvent } from 'react'
import { Icon } from '../components/Icon'
import { MoneyInput } from '../components/MoneyInput'
import { CategoryField } from '../components/CategoryField'
import { ListCategoryField } from '../components/ListCategoryField'
import { BrandFields } from '../components/BrandFields'
import { NoteField } from '../components/NoteField'
import { resolveProductBrands } from '../services/brandNames'
import { groupItemsByCategory } from '../services/categoryNames'
import type { MonthlyTemplate, RecurringItem } from '../types/shopping'

interface MonthlyTemplateScreenProps {
  listCategories: string[]
  /** Ordem do mercado salva para as categorias de produtos. */
  categoryOrder: string[]
  template: MonthlyTemplate
  saved: boolean
  categories: string[]
  categoriesSaved: boolean
  brands: string[]
  brandsSaved: boolean
  onSaveItem: (item: Omit<RecurringItem, 'id'>, id?: string) => Promise<void>
  onRemoveItem: (id: string) => Promise<void>
  onGenerate: (name: string, category: string) => Promise<void>
  onSuccess: (message: string) => void
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function MonthlyTemplateScreen({
  listCategories,
  categoryOrder,
  template,
  saved,
  categories,
  categoriesSaved,
  brands,
  brandsSaved,
  onSaveItem,
  onRemoveItem,
  onGenerate,
  onSuccess,
}: MonthlyTemplateScreenProps) {
  const [editing, setEditing] = useState<RecurringItem | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [formVersion, setFormVersion] = useState(0)
  const [brandError, setBrandError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const total = template.items.reduce((sum, item) => sum + item.quantity * item.price, 0)

  async function saveProduct(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    let selectedBrands: { brand?: string; alternativeBrand?: string }

    try {
      selectedBrands = resolveProductBrands(data, brands)
    } catch (error) {
      setBrandError(error instanceof Error ? error.message : 'Verifique as marcas selecionadas.')

      return
    }

    setBrandError('')

    try {
      await onSaveItem(
        {
          name: String(data.get('name')).trim(),
          ...selectedBrands,
          note: String(data.get('note') ?? '').trim() || undefined,
          category: String(data.get('newCategory') ?? data.get('category') ?? 'Sem categoria'),
          quantity: Number(data.get('quantity')),
          price: Number(data.get('price')),
        },
        editing?.id,
      )
    } catch (e) {
      setBrandError(e instanceof Error ? e.message : 'Não foi possível salvar o produto.')

      return
    }

    const name = String(data.get('name')).trim()

    onSuccess(editing ? `${name} atualizado no modelo.` : `${name} adicionado ao modelo.`)
    setEditing(null)
    setFormVersion((value) => value + 1)
  }

  return (
    <div className="mobile-action-screen space-y-6">
      <MobileAddButton
        label="Adicionar produto recorrente"
        onClick={() => {
          setEditing(null)
          setFormVersion((value) => value + 1)
          setBrandError('')
          requestAnimationFrame(() => inputRef.current?.focus())
        }}
      />
      <div>
        <h1 className="page-title">Lista padrão mensal</h1>
        <p className="page-description">
          Defina os produtos que você compra todo mês. Use este modelo para começar uma nova compra,
          sem precisar anotar tudo de novo.
        </p>
      </div>
      <p className="text-xs text-slate-600">
        {saved
          ? 'Produtos salvos na sua conta.'
          : 'Não foi possível salvar os produtos. Tente novamente.'}
      </p>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          aria-labelledby="recurring-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="recurring-title" className="text-lg font-bold">
              Produtos recorrentes
            </h2>
            <span className="text-sm text-slate-600">
              {template.items.length} produtos · {currency.format(total)}
            </span>
          </div>
          {!template.items.length ? (
            <div className="py-14 text-center">
              <Icon name="basket" className="mx-auto mb-4 size-10 text-brand-700" />
              <h3 className="font-semibold">O que nunca pode faltar?</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Adicione seus produtos habituais no formulário.
                <br />
                Por exemplo: arroz, café ou produtos de limpeza.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {groupItemsByCategory(template.items, categoryOrder).map((group) => (
                <section key={group.category} aria-label={group.category}>
                  <h3 className="break-words rounded-lg bg-brand-50 px-3 py-2 text-sm font-bold text-brand-800">
                    {group.category} · {group.items.length}
                  </h3>
                  <ul className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <li key={item.id} className="flex flex-wrap items-center gap-3 py-4">
                        <div className="min-w-0 flex-1 basis-36">
                          <p className="break-words font-semibold">{item.name}</p>
                          {item.note && <p className="break-words text-sm text-slate-600">{item.note}</p>}
                          {item.brand && (
                            <p className="break-words text-xs text-slate-600">
                              Marca: {item.brand}
                            </p>
                          )}
                          {item.alternativeBrand && (
                            <p className="break-words text-xs text-slate-600">
                              Se não encontrar: {item.alternativeBrand}
                            </p>
                          )}
                          <p className="mt-1 text-xs text-slate-600">
                            {item.quantity} × {currency.format(item.price)} ·{' '}
                            {currency.format(item.quantity * item.price)}
                          </p>
                        </div>
                        <button
                          className="icon-button"
                          aria-label={`Editar ${item.name}`}
                          onClick={() => {
                            setEditing(item)
                            setFormVersion((value) => value + 1)
                          }}
                        >
                          <Icon name="edit" />
                        </button>
                        <button
                          className="icon-button"
                          aria-label={`Remover ${item.name} da lista padrão`}
                          onClick={async () => {
                            try {
                              await onRemoveItem(item.id)
                            } catch (e) {
                              setBrandError(e instanceof Error ? e.message : 'Não foi possível remover o produto.')

                              return
                            }

                            if (editing?.id === item.id) {
                              setEditing(null)
                              setFormVersion((value) => value + 1)
                            }

                            onSuccess(`${item.name} removido do modelo.`)
                          }}
                        >
                          <Icon name="close" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          <form
            autoComplete="off"
            className="mt-5 space-y-3 border-t border-slate-200 pt-5"
            onSubmit={async (event) => {
              event.preventDefault()
              if (generating) return
              const data = new FormData(event.currentTarget)
              const name = String(data.get('listName')).trim()
              const category = String(data.get('listCategory') ?? '')

              setGenerating(true)
              setGenerateError('')

              try {
                await onGenerate(name, category)
              } catch (e) {
                setGenerateError(e instanceof Error ? e.message : 'Não foi possível criar a lista.')
              } finally {
                setGenerating(false)
              }
            }}
          >
            <label htmlFor="monthly-list-name" className="block text-sm font-semibold">
              Nome da nova compra
            </label>
            <input
              id="monthly-list-name"
              className="field"
              name="listName"
              defaultValue="Compras do mês"
              maxLength={80}
              pattern=".*\S.*"
              required
            />
            <ListCategoryField categories={listCategories} disabled={generating} />
            <button
              type="submit"
              disabled={!template.items.length || generating}
              className="primary-button w-full disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
            >
              <Icon name="plus" />
              Criar compra a partir do modelo
            </button>
            {generateError && (
              <p role="alert" className="text-red-700">
                {generateError}
              </p>
            )}
            <p className="text-xs leading-5 text-slate-600">
              Os produtos serão copiados como pendentes. Comprar ou alterar a nova lista mantém este
              modelo intacto.
            </p>
          </form>
        </section>
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5"
          aria-labelledby="template-product-title"
        >
          <h2 id="template-product-title" className="mb-5 text-lg font-bold">
            {editing ? 'Editar produto' : 'Adicionar produto recorrente'}
          </h2>
          <form key={formVersion} onSubmit={saveProduct} autoComplete="off" className="space-y-4">
            <label className="block text-sm font-semibold">
              Nome do produto
              <input
                className="field mt-2"
                name="name"
                ref={inputRef}
                autoFocus={Boolean(editing)}
                defaultValue={editing?.name ?? ''}
                placeholder="Ex.: Café"
                required
                pattern=".*\S.*"
                maxLength={80}
              />
            </label>
            <NoteField defaultValue={editing?.note} />
            <CategoryField
              categories={categories}
              saved={categoriesSaved}
              defaultValue={editing?.category}
            />
            <BrandFields
              brands={brands}
              saved={brandsSaved}
              brand={editing?.brand}
              alternativeBrand={editing?.alternativeBrand}
            />
            {brandError && (
              <p role="alert" className="text-sm text-red-700">
                {brandError}
              </p>
            )}
            <label className="block text-sm font-semibold">
              Quantidade mensal
              <input
                className="field mt-2"
                name="quantity"
                type="number"
                defaultValue={editing?.quantity ?? 1}
                min="1"
                max="999"
                step="1"
                required
              />
            </label>
            <MoneyInput
              name="price"
              label="Preço unitário estimado (R$)"
              defaultValue={editing?.price ?? 0}
            />
            <button className="primary-button w-full" type="submit">
              <Icon name={editing ? 'check' : 'plus'} />
              {editing ? 'Salvar alterações' : 'Adicionar ao modelo'}
            </button>
            {editing && (
              <button
                className="min-h-11 w-full rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
                type="button"
                onClick={() => {
                  setEditing(null)
                  setFormVersion((value) => value + 1)
                }}
              >
                Cancelar edição
              </button>
            )}
          </form>
        </section>
      </div>
    </div>
  )
}
