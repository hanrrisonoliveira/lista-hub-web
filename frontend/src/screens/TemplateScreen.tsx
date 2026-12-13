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
import { itemCountLabel, listTypeInfo } from '../services/listTypes'
import type { ListTemplate, RecurringItem } from '../types/shopping'

interface TemplateScreenProps {
  listCategories: string[]
  template: ListTemplate
  saved: boolean
  categories: string[]
  categoriesSaved: boolean
  brands: string[]
  brandsSaved: boolean
  onSaveItem: (item: Omit<RecurringItem, 'id'>, id?: string) => Promise<void>
  onRemoveItem: (id: string) => Promise<void>
  onGenerate: (name: string, category: string) => Promise<void>
  onSuccess: (message: string) => void
  onRename: (name: string) => Promise<void>
  onDelete: () => Promise<void>
  onBack: () => void
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function TemplateScreen({
  listCategories,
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
  onRename,
  onDelete,
  onBack,
}: TemplateScreenProps) {
  const [editing, setEditing] = useState<RecurringItem | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [formVersion, setFormVersion] = useState(0)
  const [brandError, setBrandError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generateError, setGenerateError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [templateError, setTemplateError] = useState('')
  const info = listTypeInfo(template.type)
  const total = template.items.reduce((sum, item) => sum + item.quantity * item.price, 0)

  async function saveName(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('templateName')).trim()

    setTemplateError('')

    try {
      await onRename(name)
      onSuccess('Nome do modelo atualizado.')
    } catch (e) {
      setTemplateError(e instanceof Error ? e.message : 'Não foi possível salvar o nome.')
    }
  }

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
          // Checklists não têm esses campos.
          quantity: Number(data.get('quantity') ?? 1),
          price: Number(data.get('price') ?? 0),
        },
        editing?.id,
      )
    } catch (e) {
      setBrandError(e instanceof Error ? e.message : 'Não foi possível salvar.')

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
        label={`Adicionar ${info.item} ao modelo`}
        onClick={() => {
          setEditing(null)
          setFormVersion((value) => value + 1)
          setBrandError('')
          requestAnimationFrame(() => inputRef.current?.focus())
        }}
      />
      <div>
        <button type="button" className="mb-2 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-primary-soft" onClick={onBack}>
          <Icon name="arrow" className="size-4 rotate-180" /> Todos os modelos
        </button>
        <h1 className="page-title [overflow-wrap:anywhere]">{template.name}</h1>
        <p className="page-description">
          Modelo do tipo {info.label}. Use para começar uma nova lista sem anotar tudo de novo.
        </p>
      </div>
      <p className="text-xs text-slate-600">
        {saved
          ? 'Modelo salvo na sua conta.'
          : 'Não foi possível salvar o modelo. Tente novamente.'}
      </p>
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6"
          aria-labelledby="recurring-title"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="recurring-title" className="text-lg font-bold">
              {info.type === 'MARKET' ? 'Produtos' : 'Itens'} do modelo
            </h2>
            <span className="text-sm text-slate-600">
              {itemCountLabel(info, template.items.length)}{info.hasPrices && ` · ${currency.format(total)}`}
            </span>
          </div>
          {!template.items.length ? (
            <div className="py-14 text-center">
              <Icon name={info.icon} className="mx-auto mb-4 size-10 text-brand-700" />
              <h3 className="font-semibold">O que nunca pode faltar?</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Adicione no formulário o que se repete.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {groupItemsByCategory(template.items, categories).map((group) => (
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
                          {info.hasPrices && <p className="mt-1 text-xs text-slate-600">
                            {item.quantity} × {currency.format(item.price)} ·{' '}
                            {currency.format(item.quantity * item.price)}
                          </p>}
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
                          aria-label={`Remover ${item.name} do modelo`}
                          onClick={async () => {
                            try {
                              await onRemoveItem(item.id)
                            } catch (e) {
                              setBrandError(e instanceof Error ? e.message : 'Não foi possível remover.')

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
              Nome da nova lista
            </label>
            <input
              id="monthly-list-name"
              className="field"
              name="listName"
              defaultValue={template.name}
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
              Criar lista a partir do modelo
            </button>
            {generateError && (
              <p role="alert" className="text-red-700">
                {generateError}
              </p>
            )}
            <p className="text-xs leading-5 text-slate-600">
              Os {info.items} serão copiados como pendentes. Alterar a nova lista mantém este modelo
              intacto.
            </p>
          </form>
        </section>
        <section
          className="rounded-2xl border border-slate-200 bg-white p-5"
          aria-labelledby="template-product-title"
        >
          <h2 id="template-product-title" className="mb-5 text-lg font-bold">
            {editing ? `Editar ${info.item}` : `Adicionar ${info.item}`}
          </h2>
          <form key={formVersion} onSubmit={saveProduct} autoComplete="off" className="space-y-4">
            <label className="block text-sm font-semibold">
              Nome do {info.item}
              <input
                className="field mt-2"
                name="name"
                ref={inputRef}
                autoFocus={Boolean(editing)}
                defaultValue={editing?.name ?? ''}
                placeholder={info.itemExample}
                required
                pattern=".*\S.*"
                maxLength={80}
              />
            </label>
            <NoteField defaultValue={editing?.note} placeholder={info.noteExample} />
            <CategoryField
              categories={categories}
              saved={categoriesSaved}
              defaultValue={editing?.category}
              placeholder={info.categoryExample}
            />
            {info.hasPrices && <BrandFields
              brands={brands}
              saved={brandsSaved}
              brand={editing?.brand}
              alternativeBrand={editing?.alternativeBrand}
              withAlternative={info.hasAlternativeBrand}
            />}
            {brandError && (
              <p role="alert" className="text-sm text-red-700">
                {brandError}
              </p>
            )}
            {info.hasPrices && <><label className="block text-sm font-semibold">
              Quantidade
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
            /></>}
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
      <section aria-labelledby="template-settings-title" className="surface-panel p-5 sm:p-6">
        <h2 id="template-settings-title" className="text-lg font-bold">Dados do modelo</h2>
        <form key={template.name} onSubmit={saveName} autoComplete="off" className="mt-4 flex flex-wrap items-end gap-3">
          <label className="block min-w-0 flex-1 basis-60 text-sm font-semibold">
            Nome do modelo
            <input className="field mt-2" name="templateName" defaultValue={template.name} maxLength={80} pattern=".*\S.*" required />
          </label>
          <button type="submit" className="secondary-button">Salvar nome</button>
        </form>
        {confirmDelete ? (
          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <p className="text-sm text-slate-600">Excluir este modelo e seus itens? As listas já criadas serão preservadas.</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                className="danger-button"
                onClick={() => {
                  setTemplateError('')
                  onDelete().catch((e: unknown) => setTemplateError(e instanceof Error ? e.message : 'Não foi possível excluir o modelo.'))
                }}
              >
                Excluir modelo
              </button>
              <button type="button" autoFocus className="secondary-button" onClick={() => setConfirmDelete(false)}>Cancelar</button>
            </div>
          </div>
        ) : (
          <button type="button" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => setConfirmDelete(true)}>
            <Icon name="trash" /> Excluir modelo
          </button>
        )}
        {templateError && <p role="alert" className="mt-3 text-sm text-red-700">{templateError}</p>}
      </section>
    </div>
  )
}
