import { useLayoutEffect, useState } from 'react'
import { Icon } from '../components/Icon'
import { DeleteListDialog } from '../components/DeleteListDialog'
import { ResponsiveNavigation } from '../components/home/ResponsiveNavigation'
import { PlanningCards } from '../components/home/PlanningCards'
import { SummaryCard } from '../components/SummaryCard'
import { ShoppingDialog } from '../components/home/ShoppingDialog'
import type { DialogMode } from '../components/home/ShoppingDialog'
import { useShoppingLists } from '../hooks/useShoppingLists'
import { useMonthlyTemplate } from '../hooks/useMonthlyTemplate'
import { useCategories } from '../hooks/useCategories'
import { useBrands } from '../hooks/useBrands'
import { mergeBrands, normalizeBrand, renameBrand } from '../services/brandStorage'
import { BrandsScreen } from './BrandsScreen'
import {
  defaultCategory,
  groupItemsByCategory,
  mergeCategories,
  normalizeCategory,
  renameCategory,
} from '../services/categoryStorage'
import { CategoriesScreen } from './CategoriesScreen'
import { MonthlyTemplateScreen } from './MonthlyTemplateScreen'
import { DashboardScreen } from './DashboardScreen'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

type Filter = 'all' | 'pending' | 'purchased'

type HomeScreenProps = {
  userName: string
  onSignOut: () => Promise<void>
  leaving: boolean
  logoutError: string
}

export function HomeScreen({ userName, onSignOut, leaving, logoutError }: HomeScreenProps) {
  const {
    loading,
    busy,
    error: listsError,
    reload,
    removeItem,
    lists,
    selectedList,
    setSelectedId,
    createList,
    createFromTemplate,
    addItem,
    renameItem,
    editItem,
    renameList,
    toggleItem,
    useAlternativeBrand: applyAlternativeBrand,
    setBudget,
    removeList,
    replaceCategory,
    replaceBrand,
  } = useShoppingLists()
  const monthly = useMonthlyTemplate()
  const categoryStore = useCategories()
  const brandStore = useBrands(
    monthly.template.items
      .flatMap((item) => [item.brand, item.alternativeBrand])
      .filter((name): name is string => Boolean(name)),
  )
  const brands = mergeBrands([
    ...brandStore.brands,
    ...[...monthly.template.items, ...lists.flatMap((list) => list.items)]
      .flatMap((item) => [item.brand, item.alternativeBrand])
      .filter((name): name is string => Boolean(name)),
  ])
  const categories = mergeCategories([
    ...categoryStore.categories,
    ...monthly.template.items.map((item) => item.category),
    ...lists.flatMap((list) => list.items.map((item) => item.category)),
  ])
  const [view, setView] = useState<'dashboard' | 'list' | 'template' | 'categories' | 'brands'>(
    'dashboard',
  )
  const isTemplate = view === 'template'
  const screenKey = view === 'list' ? selectedList?.id : view

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [screenKey])
  const [dialog, setDialog] = useState<DialogMode | null>(null)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const editingItem = selectedList?.items.find((item) => item.id === editingItemId)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [announcement, setAnnouncement] = useState('')
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const listToDelete = lists.find((list) => list.id === deleteId) ?? null
  const items = selectedList?.items ?? []
  const purchased = items.filter((item) => item.purchased).length
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const cartTotal = items.reduce(
    (sum, item) => sum + (item.purchased ? item.price * item.quantity : 0),
    0,
  )
  const visibleItems = items.filter(
    (item) =>
      item.name.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR')) &&
      (filter === 'all' || (filter === 'purchased' ? item.purchased : !item.purchased)),
  )

  function selectList(id: string) {
    setView('list')
    setSelectedId(id)
    setQuery('')
    setFilter('all')
  }

  async function submit(data: FormData) {
    const name = String(data.get('name') ?? '').trim()

    if (dialog === 'rename-list') {
      await renameList(name)
      setAnnouncement('Nome da lista atualizado.')
    }

    if (dialog === 'edit-item' && editingItem) {
      await editItem(editingItem.id, {
        name,
        category: categoryStore.createCategory(
          String(data.get('newCategory') ?? data.get('category') ?? defaultCategory),
        ),
        brand: String(data.get('brand') ?? '').trim() || null,
        alternativeBrand: String(data.get('alternativeBrand') ?? '').trim() || null,
        quantity: Number(data.get('quantity')),
        price: Number(data.get('price')),
      })
      setAnnouncement('Produto atualizado.')
    }

    if (dialog === 'rename-item' && editingItem) {
      await renameItem(editingItem.id, name)
      setAnnouncement(`Nome do produto atualizado para ${name}.`)
    }

    if (dialog === 'list') {
      setView('list')
      await createList(name)
      setQuery('')
      setFilter('all')
      setAnnouncement(`Lista ${name} criada.`)
    }

    if (dialog === 'item') {
      brandStore.registerBrands([
        String(data.get('brand') ?? ''),
        String(data.get('alternativeBrand') ?? ''),
      ])
      await addItem({
        name,
        brand: String(data.get('brand') ?? '').trim() || undefined,
        alternativeBrand: String(data.get('alternativeBrand') ?? '').trim() || undefined,
        category: categoryStore.createCategory(
          String(data.get('newCategory') ?? data.get('category') ?? 'Sem categoria'),
        ),
        quantity: Number(data.get('quantity')),
        price: Number(data.get('price')),
      })
      setQuery('')
      setFilter('all')
      setAnnouncement(`${name} adicionado à lista.`)
    }

    if (dialog === 'budget') {
      await setBudget(Number(data.get('budget')))
      setAnnouncement('Orçamento atualizado.')
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-50 rounded-xl bg-white p-4 font-semibold text-sage-800 focus:not-sr-only"
      >
        Pular para o conteúdo
      </a>
      <ResponsiveNavigation
        isBrands={view === 'brands'}
        onSelectBrands={() => {
          setView('brands')
          setSelectedId(null)
        }}
        isCategories={view === 'categories'}
        onSelectCategories={() => {
          setView('categories')
          setSelectedId(null)
        }}
        lists={lists}
        selectedId={view === 'list' ? (selectedList?.id ?? null) : null}
        onSelect={selectList}
        onCreate={() => setDialog('list')}
        isTemplate={isTemplate}
        templateCount={monthly.template.items.length}
        onSelectTemplate={() => {
          setView('template')
          setSelectedId(null)
        }}
        isDashboard={view === 'dashboard'}
        onSelectDashboard={() => {
          setView('dashboard')
          setSelectedId(null)
        }}
      />
      <div className="min-w-0">
        <header className="flex min-h-18 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3 sm:px-8">
          <p className="text-sm text-slate-500">
            Meu espaço{' '}
            <span className="mx-2 text-slate-300" aria-hidden="true">
              /
            </span>{' '}
            <span className="font-medium text-slate-800">
              {isTemplate
                ? 'Lista padrão mensal'
                : view === 'brands'
                  ? 'Marcas'
                  : view === 'categories'
                    ? 'Categorias'
                    : view === 'dashboard'
                      ? 'Dashboard'
                      : selectedList?.name}
            </span>
          </p>
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:ml-auto">
            <span className="inline-flex min-w-0 max-w-full items-center gap-2 rounded-full bg-sage-50 px-3 py-2 text-xs font-medium text-sage-900">
              <span className="size-2 shrink-0 rounded-full bg-sage-600" aria-hidden="true" />
              <span className="truncate" title={userName}>
                Olá, {userName}
              </span>
            </span>
            <button
              type="button"
              disabled={leaving}
              onClick={onSignOut}
              className="min-h-11 shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-sage-700 hover:bg-sage-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700 disabled:cursor-wait disabled:opacity-60"
            >
              {leaving ? 'Saindo…' : 'Sair'}
            </button>
            {logoutError && (
              <p role="alert" className="w-full text-sm text-red-700">
                {logoutError}
              </p>
            )}
          </div>
        </header>
        <main
          key={screenKey}
          id="main-content"
          className="screen-enter mx-auto max-w-[1320px] px-5 py-8 sm:px-8 sm:py-10 xl:px-12"
          tabIndex={-1}
        >
          {loading && <p role="status">Carregando suas listas…</p>}
          {listsError && (
            <div role="alert" className="mb-5 text-red-700">
              {listsError}{' '}
              <button type="button" onClick={reload} disabled={busy}>
                Tentar novamente
              </button>
            </div>
          )}
          <fieldset disabled={loading || busy} className="min-w-0 border-0 p-0">
            {view === 'brands' ? (
              <BrandsScreen
                brands={brands}
                saved={brandStore.saved}
                onCreate={(name) => brandStore.registerBrands([name])}
                onRename={async (current, name) => {
                  try {
                    const updated = renameBrand(brands, current, name)

                    await replaceBrand(current, normalizeBrand(name))
                    brandStore.updateBrands(updated)
                    monthly.replaceBrand(current, normalizeBrand(name))

                    return null
                  } catch (error) {
                    return error instanceof Error
                      ? error.message
                      : 'Não foi possível editar a marca.'
                  }
                }}
                onRemove={async (name) => {
                  await replaceBrand(name)
                  brandStore.updateBrands(brands.filter((brand) => brand !== name))
                  monthly.replaceBrand(name)
                }}
              />
            ) : view === 'categories' ? (
              <CategoriesScreen
                categories={categories}
                saved={categoryStore.saved}
                onCreate={categoryStore.createCategory}
                onRename={async (current, name) => {
                  try {
                    const updated = renameCategory(categories, current, name)
                    const next = normalizeCategory(name)

                    await replaceCategory(current, next)
                    categoryStore.updateCategories(updated)
                    monthly.replaceCategory(current, next)

                    return null
                  } catch (error) {
                    return error instanceof Error
                      ? error.message
                      : 'Não foi possível editar a categoria.'
                  }
                }}
                onRemove={async (category) => {
                  if (category === defaultCategory) return
                  await replaceCategory(category, defaultCategory)
                  categoryStore.updateCategories(categories.filter((name) => name !== category))
                  monthly.replaceCategory(category, defaultCategory)
                }}
              />
            ) : view === 'dashboard' ? (
              <DashboardScreen
                lists={lists}
                templateCount={monthly.template.items.length}
                onOpenList={selectList}
                onCreateList={() => setDialog('list')}
                onDeleteList={setDeleteId}
                onOpenTemplate={() => {
                  setView('template')
                  setSelectedId(null)
                }}
              />
            ) : isTemplate ? (
              <MonthlyTemplateScreen
                template={monthly.template}
                saved={monthly.saved}
                categories={categories}
                categoriesSaved={categoryStore.saved}
                brands={brands}
                brandsSaved={brandStore.saved}
                onSaveItem={(item, id) => {
                  brandStore.registerBrands([item.brand, item.alternativeBrand])
                  monthly.saveItem(
                    { ...item, category: categoryStore.createCategory(item.category) },
                    id,
                  )
                }}
                onRemoveItem={monthly.removeItem}
                onGenerate={async (name) => {
                  await createFromTemplate(monthly.template, name)
                  setView('list')
                  setQuery('')
                  setFilter('all')
                  setAnnouncement(`Lista ${name} criada a partir do modelo mensal.`)
                }}
              />
            ) : selectedList ? (
              <>
                <div className="mb-8 flex flex-wrap items-center justify-between gap-5">
                  <div>
                    <p className="mb-3 text-[11px] font-bold tracking-[0.18em] text-sage-700">
                      SUA LISTA DE COMPRAS
                    </p>
                    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                      {selectedList.name}
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
                      Planeje com calma. Leve só o que precisa.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Editar nome da lista"
                      onClick={() => setDialog('rename-list')}
                    >
                      <Icon name="edit" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteId(selectedList.id)}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-800"
                    >
                      <Icon name="trash" />
                      Excluir lista
                    </button>
                    <button
                      className="primary-button"
                      onClick={() => {
                        setView('dashboard')
                        setSelectedId(null)
                      }}
                    >
                      <Icon name="arrow" className="rotate-180" />
                      Voltar à dashboard
                    </button>
                  </div>
                </div>
                <section aria-label="Resumo da lista" className="mb-6 grid gap-4 md:grid-cols-3">
                  <SummaryCard
                    label="Itens na lista"
                    value={String(items.length).padStart(1, '0')}
                    detail="produtos para organizar"
                    variant="items"
                  />
                  <SummaryCard
                    label="Já no carrinho"
                    value={String(purchased).padStart(1, '0')}
                    detail={`de ${items.length} produtos da lista`}
                    variant="purchased"
                  />
                  <SummaryCard
                    label="Total estimado"
                    value={currency.format(total)}
                    detail="para comprar sem surpresas"
                    variant="total"
                  />
                </section>
                <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
                  <section
                    aria-labelledby="list-title"
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    <div className="p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sage-50 text-sage-700">
                            <Icon name="basket" />
                          </span>
                          <div className="min-w-0">
                            <h2 id="list-title" className="break-words text-lg font-bold">
                              {selectedList.name}
                            </h2>
                            <p className="mt-1 text-xs text-slate-600">
                              Tudo o que precisa, em um só lugar.
                            </p>
                          </div>
                        </div>
                        <button className="primary-button" onClick={() => setDialog('item')}>
                          <Icon name="plus" />
                          Adicionar item
                        </button>
                      </div>
                      <label className="relative mt-6 block">
                        <span className="sr-only">Buscar produtos nesta lista</span>
                        <Icon name="search" className="absolute left-4 top-3.5 text-slate-500" />
                        <input
                          className="field pl-12"
                          type="search"
                          autoComplete="off"
                          placeholder="Buscar na lista…"
                          value={query}
                          onChange={(event) => setQuery(event.target.value)}
                        />
                      </label>
                    </div>
                    <div
                      role="group"
                      aria-label="Filtrar produtos"
                      className="flex gap-4 border-b border-slate-200 px-5 sm:gap-6 sm:px-6"
                    >
                      {(
                        [
                          { key: 'all', label: 'Todos', count: items.length },
                          { key: 'pending', label: 'Pendentes', count: items.length - purchased },
                          { key: 'purchased', label: 'Comprados', count: purchased },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          aria-pressed={filter === tab.key}
                          onClick={() => setFilter(tab.key)}
                          className={`flex min-h-12 items-center gap-2 border-b-2 text-xs font-semibold sm:text-sm ${filter === tab.key ? 'border-sage-700 text-sage-800' : 'border-transparent text-slate-600 hover:text-sage-800'}`}
                        >
                          {tab.label}
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-xs ${filter === tab.key ? 'bg-sage-100' : 'bg-slate-100'}`}
                          >
                            {tab.count}
                          </span>
                        </button>
                      ))}
                    </div>
                    {items.length === 0 ? (
                      <div className="flex min-h-[360px] flex-col items-center justify-center px-5 py-10 text-center sm:min-h-[410px]">
                        <div className="relative mb-6">
                          <div className="flex size-24 items-center justify-center rounded-[28px] bg-sage-100 text-sage-700">
                            <Icon name="basket" className="size-12" />
                          </div>
                          <span className="absolute -right-3 -top-2 flex size-9 items-center justify-center rounded-xl border-4 border-white bg-slate-200 text-slate-800">
                            <Icon name="plus" className="size-4" />
                          </span>
                          <span
                            className="absolute -bottom-2 -left-3 size-5 rounded-full border-4 border-white bg-sage-300"
                            aria-hidden="true"
                          />
                        </div>
                        <p className="mb-2 text-xs font-bold tracking-widest text-sage-700">
                          TUDO COMEÇA COM O PRIMEIRO ITEM
                        </p>
                        <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                          Uma lista cheia de possibilidades
                        </h3>
                        <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">
                          Do café da manhã ao jantar: anote o que falta e deixe o resto com a sua
                          lista.
                        </p>
                        <button className="primary-button mt-6" onClick={() => setDialog('item')}>
                          <Icon name="plus" />
                          Adicionar primeiro item
                        </button>
                        <p className="mt-4 text-xs text-slate-500">
                          Uma coisa a menos para guardar na cabeça.
                        </p>
                      </div>
                    ) : visibleItems.length === 0 ? (
                      <p className="px-6 py-20 text-center text-slate-600">
                        Nenhum produto encontrado neste filtro.
                      </p>
                    ) : (
                      <div className="min-h-[360px] space-y-4 px-5 py-4 sm:px-6">
                        {groupItemsByCategory(visibleItems).map((group) => (
                          <section key={group.category} aria-label={group.category}>
                            <h3 className="break-words rounded-lg bg-sage-50 px-3 py-2 text-sm font-bold text-sage-800">
                              {group.category} · {group.items.length}
                            </h3>
                            <ul className="divide-y divide-slate-100">
                              {group.items.map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-center justify-between gap-4 py-4"
                                >
                                  <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                                    <input
                                      type="checkbox"
                                      checked={item.purchased}
                                      onChange={() => {
                                        void toggleItem(item.id).catch(() => {})
                                        setAnnouncement(
                                          `${item.name} ${item.purchased ? 'marcado como pendente' : 'marcado como comprado'}.`,
                                        )
                                      }}
                                      className="size-5 shrink-0 accent-sage-700"
                                    />
                                    <span className="min-w-0">
                                      <span
                                        className={`block break-words font-medium ${item.purchased ? 'text-slate-500 line-through' : ''}`}
                                      >
                                        {item.name}
                                      </span>
                                      {item.brand && (
                                        <span className="block break-words text-xs text-slate-600">
                                          Marca: {item.brand}
                                        </span>
                                      )}
                                      {item.alternativeBrand && (
                                        <span className="block break-words text-xs text-slate-600">
                                          Alternativa: {item.alternativeBrand}
                                        </span>
                                      )}
                                      <span className="block text-xs text-slate-600">
                                        {item.quantity} × {currency.format(item.price)}
                                        <span className="ml-2">
                                          {item.purchased ? 'Comprado' : 'Pendente'}
                                        </span>
                                      </span>
                                    </span>
                                  </label>
                                  <div className="flex max-w-[45%] flex-col items-end gap-2 text-right">
                                    <button
                                      type="button"
                                      className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-sage-700 hover:bg-sage-50"
                                      aria-label={`Editar ${item.name}`}
                                      onClick={() => {
                                        setEditingItemId(item.id)
                                        setDialog('edit-item')
                                      }}
                                    >
                                      <Icon name="edit" className="size-4" />
                                      Editar produto
                                    </button>
                                    <button
                                      type="button"
                                      className="icon-button"
                                      aria-label={`Remover ${item.name}`}
                                      onClick={() => {
                                        void removeItem(item.id).catch(() => {})
                                      }}
                                    >
                                      <Icon name="trash" />
                                    </button>
                                    {item.alternativeBrand && !item.purchased && (
                                      <button
                                        type="button"
                                        className="min-h-11 break-words rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-sage-700 hover:bg-sage-50"
                                        aria-label={`Usar a marca ${item.alternativeBrand} para ${item.name}`}
                                        onClick={() => {
                                          void applyAlternativeBrand(item.id).catch(() => {})
                                          setAnnouncement(
                                            `Marca de ${item.name} alterada para ${item.alternativeBrand}.`,
                                          )
                                        }}
                                      >
                                        Usar {item.alternativeBrand}
                                      </button>
                                    )}
                                    <span className="shrink-0 text-sm font-semibold">
                                      {currency.format(item.price * item.quantity)}
                                    </span>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </section>
                        ))}
                      </div>
                    )}
                    <footer className="flex flex-wrap justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-4 text-xs text-slate-600 sm:px-6">
                      <span className="flex items-center gap-2">
                        <Icon name="check" className="size-4 text-sage-700" />
                        {purchased} de {items.length} produtos comprados
                      </span>
                      <span>
                        <strong className="text-slate-900">{currency.format(total)}</strong> total
                        estimado
                      </span>
                    </footer>
                  </section>
                  <PlanningCards
                    purchased={purchased}
                    count={items.length}
                    budget={selectedList.budget}
                    total={total}
                    cartTotal={cartTotal}
                    onEditBudget={() => setDialog('budget')}
                  />
                </div>
              </>
            ) : null}
          </fieldset>
          <footer className="mt-8 flex flex-wrap justify-between gap-3 text-xs text-slate-500">
            <p>Feito para deixar sua rotina mais leve.</p>
            <p>
              {isTemplate && monthly.saved
                ? 'ListaHub · Modelo salvo neste navegador'
                : 'ListaHub · Listas salvas na sua conta'}
            </p>
          </footer>
        </main>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <ShoppingDialog
        mode={dialog}
        budget={selectedList?.budget ?? 0}
        itemName={editingItem?.name}
        item={dialog === 'edit-item' ? editingItem : undefined}
        listName={selectedList?.name}
        categories={categories}
        categoriesSaved={categoryStore.saved}
        brands={brands}
        brandsSaved={brandStore.saved}
        onClose={() => setDialog(null)}
        onSubmit={submit}
        busy={busy}
      />
      <DeleteListDialog
        list={listToDelete}
        busy={busy}
        onCancel={() => setDeleteId(null)}
        onConfirm={async () => {
          if (!listToDelete) return
          await removeList(listToDelete.id)
          setDeleteId(null)

          if (selectedList?.id === listToDelete.id) {
            setView('dashboard')
            setQuery('')
            setFilter('all')
          }

          setAnnouncement(`Lista ${listToDelete.name} excluída.`)
          requestAnimationFrame(() => document.getElementById('main-content')?.focus())
        }}
      />
    </div>
  )
}
