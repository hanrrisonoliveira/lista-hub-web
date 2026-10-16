import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Toast } from '../components/Toast'
import { ScreenLoadingSkeleton } from '../components/ScreenLoadingSkeleton'
import { useHomeRoute } from '../hooks/useHomeRoute'
import { DeleteListDialog } from '../components/DeleteListDialog'
import type { ListAction } from '../services/listLifecycle'
import { getListCategories } from '../services/listCategories'
import { ResponsiveNavigation } from '../components/home/ResponsiveNavigation'
import { ShoppingDialog } from '../components/home/ShoppingDialog'
import type { DialogMode } from '../components/home/ShoppingDialog'
import { useShoppingLists } from '../hooks/useShoppingLists'
import { usePlanning } from '../hooks/usePlanning'
import { mergeBrands, normalizeBrand, renameBrand } from '../services/brandStorage'
import { BrandsScreen } from './BrandsScreen'
import {
  defaultCategory,
  mergeCategories,
  normalizeCategory,
  renameCategory,
} from '../services/categoryStorage'
import { CategoriesScreen } from './CategoriesScreen'
import { ListCategoriesScreen } from './ListCategoriesScreen'
import { MonthlyTemplateScreen } from './MonthlyTemplateScreen'
import { DashboardScreen } from './DashboardScreen'
import { ListsHistoryScreen } from './ListsHistoryScreen'
import { ShoppingListScreen } from './ShoppingListScreen'
import { ProfileScreen } from './ProfileScreen'
import type { AuthUser } from '../services/auth'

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
    <div className="min-h-dvh lg:grid lg:grid-cols-[272px_minmax(0,1fr)]">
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
        <header className="flex min-h-20 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 sm:px-8 xl:px-10">
          <p className="hidden text-sm text-slate-500 sm:block">
            Meu espaço{' '}
            <span className="mx-2 text-slate-300" aria-hidden="true">
              /
            </span>{' '}
            <span className="font-medium text-slate-800">
              {view === 'profile' ? 'Meu perfil' : isTemplate
                ? 'Lista padrão mensal'
                : view === 'brands'
                  ? 'Marcas de produtos'
                  : view === 'list-categories' ? 'Categorias de listas'
                    : view === 'categories'
                      ? 'Categorias de produtos'
                      : view === 'dashboard'
                        ? 'Visão geral'
                        : view === 'completed' ? 'Listas finalizadas'
                          : view === 'archived' ? 'Listas arquivadas'
                            : selectedList?.name}
            </span>
          </p>
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 sm:ml-auto">
            <span className="inline-flex min-w-0 max-w-full items-center gap-3 text-sm font-medium text-slate-700">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800" aria-hidden="true">
                {userName.trim().charAt(0).toLocaleUpperCase('pt-BR')}
              </span>
              <span className="min-w-0 [overflow-wrap:anywhere]">
                Olá, {userName}
              </span>
            </span>
            <button
              type="button"
              disabled={leaving}
              onClick={onSignOut}
              className="min-h-11 shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-wait disabled:opacity-60"
            >
              {leaving ? 'Saindo…' : 'Sair'}
            </button>
            {logoutError && (
              <p role="alert" className="page-feedback w-full text-sm text-red-700">
                {logoutError}
              </p>
            )}
          </div>
        </header>
        <main
          key={screenKey}
          id="main-content"
          className="screen-enter mx-auto max-w-[1440px] px-4 py-6 focus-visible:outline-none sm:px-8 sm:py-8 xl:px-10"
          tabIndex={-1}
        >
          <p role="status" className="sr-only">{loading ? 'Carregando suas listas…' : ''}</p>
          <fieldset disabled={view !== 'profile' && (loading || busy || Boolean(planning.loadingError))} className="min-w-0 border-0 p-0">
            {view === 'profile' ? <ProfileScreen user={user} /> : view === 'completed' || view === 'archived' ? (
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
              />
            ) : null}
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
