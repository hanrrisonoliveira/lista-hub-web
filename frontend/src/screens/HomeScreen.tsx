import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Toast } from '../components/Toast'
import { ScreenLoadingSkeleton } from '../components/home/ScreenLoadingSkeleton'
import { useHomeRoute } from '../hooks/useHomeRoute'
import { DeleteListDialog } from '../components/home/DeleteListDialog'
import type { ListAction } from '../services/listLifecycle'
import { getListCategories } from '../services/listCategories'
import { ResponsiveNavigation } from '../components/home/ResponsiveNavigation'
import { HomeHeader, screenTitle } from '../components/home/HomeHeader'
import { ShoppingDialog } from '../components/home/ShoppingDialog'
import type { DialogMode } from '../components/home/ShoppingDialog'
import { useShoppingLists } from '../hooks/useShoppingLists'
import { usePlanning } from '../hooks/usePlanning'
import { mergeBrands, normalizeBrand, renameBrand } from '../services/brandNames'
import {
  defaultCategory,
  mergeCategories,
  normalizeCategory,
  renameCategory,
} from '../services/categoryNames'
import { DashboardScreen } from './DashboardScreen'
import { ShoppingListScreen } from './ShoppingListScreen'
import type { AuthUser } from '../services/auth'

// Screens outside the main flow load on first visit, keeping the first download small.
const BrandsScreen = lazy(() => import('./BrandsScreen').then((m) => ({ default: m.BrandsScreen })))
const CategoriesScreen = lazy(() => import('./CategoriesScreen').then((m) => ({ default: m.CategoriesScreen })))
const ListCategoriesScreen = lazy(() => import('./ListCategoriesScreen').then((m) => ({ default: m.ListCategoriesScreen })))
const MonthlyTemplateScreen = lazy(() => import('./MonthlyTemplateScreen').then((m) => ({ default: m.MonthlyTemplateScreen })))
const ListsHistoryScreen = lazy(() => import('./ListsHistoryScreen').then((m) => ({ default: m.ListsHistoryScreen })))
const ProfileScreen = lazy(() => import('./ProfileScreen').then((m) => ({ default: m.ProfileScreen })))

function ScreenFallback() {
  return (
    <div className="flex min-h-40 items-center justify-center" role="status">
      <span className="size-8 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" aria-hidden="true" />
      <span className="sr-only">Carregando…</span>
    </div>
  )
}

type HomeScreenProps = {
  user: AuthUser
  onSignOut: () => Promise<void>
  leaving: boolean
  logoutError: string
}

export function HomeScreen({ user, onSignOut, leaving, logoutError }: HomeScreenProps) {
  const userName = user.name
  const { route, navigate } = useHomeRoute()
  const view = route.view
  const historyView = view === 'completed' || view === 'archived' ? view : null
  const routeListId = route.view === 'list' ? route.listId : null
  const planning = usePlanning()
  const {
    loading: listsLoading,
    busy: listsBusy,
    error: listMutationError,
    loadingError: listsError,
    clearError: clearListError,
    reload,
    removeItem,
    lists,
    selectedList,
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
    transitionList,
  } = useShoppingLists(planning.rememberItemLabels, routeListId, planning.rememberListCategory)
  const loading = listsLoading || planning.loading
  const [hasLoaded, setHasLoaded] = useState(false)

  useEffect(() => {
    if (!loading) setHasLoaded(true)
  }, [loading])
  const busy = listsBusy || planning.busy

  async function changeListStatus(id: string, action: ListAction) {
    await transitionList(id, action)
    setSuccessMessage(action === 'complete' ? 'Lista finalizada. As pendências foram preservadas.'
      : action === 'archive' ? 'Lista arquivada. Acesse Listas arquivadas no menu.'
        : action === 'restore' ? 'Lista restaurada em Finalizadas.' : 'Lista reaberta para continuar as compras.')
    requestAnimationFrame(() => document.getElementById('main-content')?.focus())
  }

  const monthly = { ...planning, saved: !planning.loadingError }
  const listCategories = mergeCategories([...planning.listCategories, ...getListCategories(lists.filter((list) => !list.completedAt))])
  const categoryStore = { categories: planning.categories, saved: !planning.loadingError }
  const brandStore = { brands: planning.brands, saved: !planning.loadingError }
  const brands = mergeBrands([
    ...brandStore.brands,
    ...[...monthly.template.items, ...lists.filter((list) => !list.completedAt).flatMap((list) => list.items)]
      .flatMap((item) => [item.brand, item.alternativeBrand])
      .filter((name): name is string => Boolean(name)),
  ])
  const categories = mergeCategories([
    ...categoryStore.categories,
    ...monthly.template.items.map((item) => item.category),
    ...lists.filter((list) => !list.completedAt).flatMap((list) => list.items.map((item) => item.category)),
  ])
  const isTemplate = view === 'template'
  const screenKey = view === 'list' ? selectedList?.id : view
  const previousScreenKey = useRef(screenKey)

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    if (previousScreenKey.current === screenKey) return
    previousScreenKey.current = screenKey
    const frame = requestAnimationFrame(() => {
      if (!document.querySelector('dialog[open]'))
        document.getElementById('main-content')?.focus({ preventScroll: true })
    })

    return () => cancelAnimationFrame(frame)
  }, [screenKey])
  const [dialog, setDialog] = useState<DialogMode | null>(null)
  const [editingItemId, setEditingItemId] = useState<string | null>(null)
  const editingItem = selectedList?.items.find((item) => item.id === editingItemId)
  const [announcement, setAnnouncement] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [loadingErrorNotice, setLoadingErrorNotice] = useState('')
  const clearPlanningError = planning.clearError
  const feedbackError = listMutationError || planning.error
  const toastError = loadingErrorNotice || feedbackError

  useEffect(() => {
    setLoadingErrorNotice(listsError || planning.loadingError)
  }, [listsError, planning.loadingError])

  const dismissFeedback = useCallback(() => {
    setSuccessMessage('')
    setLoadingErrorNotice('')
    clearListError()
    clearPlanningError()
  }, [clearListError, clearPlanningError])
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const listToDelete = lists.find((list) => list.id === deleteId) ?? null

  useEffect(() => {
    setDialog(null)
    setDeleteId(null)
    setEditingItemId(null)
  }, [view, routeListId])

  useEffect(() => {
    if (route.view === 'list' && !listsLoading && !listsError && !selectedList) {
      navigate({ view: 'dashboard' }, true)
      setAnnouncement('Esta lista não está mais disponível.')
    }
  }, [route, listsLoading, listsError, selectedList, navigate])

  function selectList(id: string) {
    navigate({ view: 'list', listId: id })
  }

  async function submit(data: FormData) {
    const name = String(data.get('name') ?? '').trim()

    if (dialog === 'rename-list') {
      await renameList(name, String(data.get('listCategory') ?? ''))
      setSuccessMessage('Lista atualizada.')
    }

    if (dialog === 'edit-item' && editingItem) {
      await editItem(editingItem.id, {
        name,
        category: normalizeCategory(
          String(data.get('newCategory') ?? data.get('category') ?? defaultCategory),
        ),
        brand: String(data.get('brand') ?? '').trim() || null,
        alternativeBrand: String(data.get('alternativeBrand') ?? '').trim() || null,
        note: String(data.get('note') ?? '').trim() || null,
        quantity: Number(data.get('quantity')),
        price: Number(data.get('price')),
      })
      setSuccessMessage(`${name} atualizado na lista.`)
    }

    if (dialog === 'purchase' && editingItem) {
      const purchasedQuantity = Number(data.get('purchasedQuantity'))

      await editItem(editingItem.id, { purchasedQuantity })
      setAnnouncement(`Quantidade comprada de ${editingItem.name} atualizada para ${purchasedQuantity}.`)
    }

    if (dialog === 'rename-item' && editingItem) {
      await renameItem(editingItem.id, name)
      setSuccessMessage(`Nome do produto atualizado para ${name}.`)
    }

    if (dialog === 'list') {
      const id = await createList(name, String(data.get('listCategory') ?? ''))

      selectList(id)
      setSuccessMessage(`Lista ${name} criada.`)
    }

    if (dialog === 'item') {
      await addItem({
        name,
        brand: String(data.get('brand') ?? '').trim() || undefined,
        alternativeBrand: String(data.get('alternativeBrand') ?? '').trim() || undefined,
        note: String(data.get('note') ?? '').trim() || undefined,
        category: normalizeCategory(
          String(data.get('newCategory') ?? data.get('category') ?? 'Sem categoria'),
        ),
        quantity: Number(data.get('quantity')),
        price: Number(data.get('price')),
      })
      setSuccessMessage(`${name} adicionado à lista.`)
    }

    if (dialog === 'budget') {
      await setBudget(Number(data.get('budget')))
      setSuccessMessage('Orçamento atualizado.')
    }
  }

  return (
    <div className="bottom-nav-space min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
      <a
        href="#main-content"
        onClick={(event) => {
          event.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
        className="sr-only fixed left-4 top-4 z-50 rounded-xl bg-white p-4 font-semibold text-brand-800 focus:not-sr-only"
      >
        Pular para o conteúdo
      </a>
      <ResponsiveNavigation
        userName={userName}
        isProfile={view === 'profile'}
        isBrands={view === 'brands'}
        onSelectBrands={() => {
          navigate({ view: 'brands' })
        }}
        isCategories={view === 'categories'}
        isListCategories={view === 'list-categories'}
        onSelectListCategories={() => navigate({ view: 'list-categories' })}
        onSelectCategories={() => {
          navigate({ view: 'categories' })
        }}
        lists={lists}
        historyView={historyView}
        onSelectHistory={(view) => navigate({ view })}
        selectedId={view === 'list' ? (selectedList?.id ?? null) : null}
        onSelect={selectList}
        onCreate={() => setDialog('list')}
        isTemplate={isTemplate}
        templateCount={monthly.template.items.length}
        onSelectTemplate={() => {
          navigate({ view: 'template' })
        }}
        isDashboard={view === 'dashboard'}
        onSelectDashboard={() => {
          navigate({ view: 'dashboard' })
        }}
      />
      <div className="min-w-0">
        <HomeHeader
          title={screenTitle(view, selectedList?.name)}
          userName={userName}
          leaving={leaving}
          logoutError={logoutError}
          onSignOut={onSignOut}
        />
        <main
          key={screenKey}
          id="main-content"
          className="screen-enter mx-auto max-w-[1440px] px-4 py-6 focus-visible:outline-none sm:px-8 sm:py-8 xl:px-10"
          tabIndex={-1}
        >
          <p role="status" className="sr-only">{loading ? 'Carregando suas listas…' : ''}</p>
          <fieldset disabled={view !== 'profile' && (loading || busy || Boolean(planning.loadingError))} className="min-w-0 border-0 p-0">
            <Suspense fallback={<ScreenFallback />}>
              {view === 'profile' ? <ProfileScreen user={user} leaving={leaving} logoutError={logoutError} onSignOut={() => { void onSignOut() }} /> : view === 'completed' || view === 'archived' ? (
                <ListsHistoryScreen
                  status={view}
                  lists={lists}
                  loading={loading && !hasLoaded}
                  busy={busy}
                  onOpenList={selectList}
                  onDeleteList={setDeleteId}
                  onListAction={changeListStatus}
                  onBack={() => navigate({ view: 'dashboard' })}
                />
              ) : loading && !hasLoaded && view !== 'dashboard' ? (
                <ScreenLoadingSkeleton view={view} />
              ) : view === 'list-categories' ? (
                <ListCategoriesScreen
                  categories={planning.listCategories}
                  saved={!planning.loadingError}
                  onCreate={planning.createListCategory}
                  onRename={async (current, name) => {
                    try {
                      await planning.changeListCategory(current, name)
                      reload()

                      return null
                    } catch (error) {
                      return error instanceof Error ? error.message : 'Não foi possível editar a categoria da lista.'
                    }
                  }}
                  onRemove={async (name) => {
                    await planning.changeListCategory(name)
                    reload()
                  }}
                />
              ) : view === 'brands' ? (
                <BrandsScreen
                  brands={brands}
                  saved={brandStore.saved}
                  onCreate={(name) => planning.create('brands', name)}
                  onRename={async (current, name) => {
                    try {
                      renameBrand(brands, current, name)
                      await planning.change('brands', current, normalizeBrand(name))
                      reload()

                      return null
                    } catch (error) {
                      return error instanceof Error
                        ? error.message
                        : 'Não foi possível editar a marca.'
                    }
                  }}
                  onRemove={async (name) => {
                    await planning.change('brands', name)
                    reload()
                  }}
                />
              ) : view === 'categories' ? (
                <CategoriesScreen
                  categories={categories}
                  saved={categoryStore.saved}
                  onSaveOrder={planning.orderCategories}
                  onCreate={(name) => planning.create('categories', name)}
                  onRename={async (current, name) => {
                    try {
                      renameCategory(categories, current, name)
                      const next = normalizeCategory(name)

                      await planning.change('categories', current, next)
                      reload()

                      return null
                    } catch (error) {
                      return error instanceof Error
                        ? error.message
                        : 'Não foi possível editar a categoria.'
                    }
                  }}
                  onRemove={async (category) => {
                    if (category === defaultCategory) return
                    await planning.change('categories', category)
                    reload()
                  }}
                />
              ) : view === 'dashboard' ? (
                <DashboardScreen
                  busy={busy}
                  initialLoading={loading && !hasLoaded}
                  lists={lists}
                  onListAction={changeListStatus}
                  templateCount={monthly.template.items.length}
                  onOpenList={selectList}
                  onCreateList={() => setDialog('list')}
                  onDeleteList={setDeleteId}
                  onOpenTemplate={() => {
                    navigate({ view: 'template' })
                  }}
                />
              ) : isTemplate ? (
                <MonthlyTemplateScreen
                  listCategories={listCategories}
                  categoryOrder={categories}
                  template={monthly.template}
                  saved={monthly.saved}
                  categories={categories}
                  categoriesSaved={categoryStore.saved}
                  brands={brands}
                  brandsSaved={brandStore.saved}
                  onSaveItem={monthly.saveItem}
                  onSuccess={setSuccessMessage}
                  onRemoveItem={monthly.removeItem}
                  onGenerate={async (name, category) => {
                    const id = await createFromTemplate(monthly.template, name, category)

                    selectList(id)
                    setSuccessMessage(`Lista ${name} criada a partir do modelo mensal.`)
                  }}
                />
              ) : selectedList?.itemsLoaded === false ? (
                <ScreenLoadingSkeleton view="list" />
              ) : selectedList ? (
                <ShoppingListScreen
                  key={selectedList.id}
                  selectedList={selectedList}
                  busy={busy}
                  onListAction={changeListStatus}
                  onOpenDialog={setDialog}
                  onDeleteList={setDeleteId}
                  onEditItem={(id) => {
                    setEditingItemId(id)
                    setDialog('edit-item')
                  }}
                  onEditPurchase={(id) => {
                    setEditingItemId(id)
                    setDialog('purchase')
                  }}
                  onBack={() => {
                    navigate({ view: 'dashboard' })
                  }}
                  onAnnounce={setAnnouncement}
                  toggleItem={toggleItem}
                  removeItem={async (id) => {
                    const item = selectedList.items.find((product) => product.id === id)

                    await removeItem(id)
                    setSuccessMessage(`${item?.name ?? 'Produto'} removido da lista.`)
                  }}
                  applyAlternativeBrand={applyAlternativeBrand}
                  categoryOrder={categories}
                  templateItems={monthly.template.items}
                  onQuickAdd={(product) => addItem(product)}
                  onIncreaseQuantity={(item) => editItem(item.id, { quantity: Math.min(item.quantity + 1, 999) })}
                />
              ) : null}
            </Suspense>
          </fieldset>
          <footer className="mt-8 flex flex-wrap justify-between gap-3 text-xs text-slate-500">
            <p>Feito para deixar sua rotina mais leve.</p>
            <p>
              {view === 'profile' ? 'ListaHub · Sua conta' : isTemplate && monthly.saved
                ? 'ListaHub · Modelo salvo na sua conta'
                : 'ListaHub · Listas salvas na sua conta'}
            </p>
          </footer>
        </main>
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <ShoppingDialog
        listCategories={listCategories}
        listCategory={selectedList?.category}
        mode={dialog}
        budget={selectedList?.budget ?? 0}
        itemName={editingItem?.name}
        item={dialog === 'edit-item' || dialog === 'purchase' ? editingItem : undefined}
        listName={selectedList?.name}
        categories={categories}
        categoriesSaved={categoryStore.saved}
        brands={brands}
        brandsSaved={brandStore.saved}
        onClose={() => setDialog(null)}
        onSubmit={submit}
        busy={busy}
      />
      <Toast
        message={toastError || successMessage}
        variant={toastError ? 'error' : 'success'}
        onDismiss={dismissFeedback}
        action={loadingErrorNotice ? {
          label: 'Tentar novamente',
          disabled: loading || busy,
          onClick: () => {
            if (listsError) reload()
            if (planning.loadingError) planning.reload()
          },
        } : undefined}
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
            navigate({ view: 'dashboard' }, true)
          }

          setSuccessMessage(`Lista ${listToDelete.name} excluída.`)
          requestAnimationFrame(() => document.getElementById('main-content')?.focus())
        }}
      />
    </div>
  )
}
