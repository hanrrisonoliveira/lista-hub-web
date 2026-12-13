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
import { listTypeInfo } from '../services/listTypes'
import type { ListType } from '../types/shopping'
import type { AuthUser } from '../services/auth'

// Screens outside the main flow load on first visit, keeping the first download small.
const BrandsScreen = lazy(() => import('./BrandsScreen').then((m) => ({ default: m.BrandsScreen })))
const CategoriesScreen = lazy(() => import('./CategoriesScreen').then((m) => ({ default: m.CategoriesScreen })))
const ListCategoriesScreen = lazy(() => import('./ListCategoriesScreen').then((m) => ({ default: m.ListCategoriesScreen })))
const TemplatesScreen = lazy(() => import('./TemplatesScreen').then((m) => ({ default: m.TemplatesScreen })))
const TemplateScreen = lazy(() => import('./TemplateScreen').then((m) => ({ default: m.TemplateScreen })))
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
        : action === 'restore' ? 'Lista restaurada em Finalizadas.' : 'Lista reaberta.')
    requestAnimationFrame(() => document.getElementById('main-content')?.focus())
  }

  const { templates } = planning
  const selectedTemplate = route.view === 'template' ? templates.find((template) => template.id === route.templateId) : undefined
  const listCategories = mergeCategories([...planning.listCategories, ...getListCategories(lists.filter((list) => !list.completedAt))])
  const categoryStore = { saved: !planning.loadingError }
  const brandStore = { brands: planning.brands, saved: !planning.loadingError }
  const brands = mergeBrands([
    ...brandStore.brands,
    ...[...templates.flatMap((template) => template.items), ...lists.filter((list) => !list.completedAt).flatMap((list) => list.items)]
      .flatMap((item) => [item.brand, item.alternativeBrand])
      .filter((name): name is string => Boolean(name)),
  ])
  const categoriesFor = (type: ListType) => mergeCategories([
    ...planning.categories[type],
    ...[...templates, ...lists.filter((list) => !list.completedAt)]
      .filter((entry) => listTypeInfo(entry.type).type === type)
      .flatMap((entry) => entry.items.map((item) => item.category)),
  ])
  const selectedType = listTypeInfo(selectedList?.type).type
  const isTemplate = view === 'templates' || view === 'template'
  const screenKey = view === 'list' ? selectedList?.id : view === 'template' ? selectedTemplate?.id : view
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

  const missingTemplate = view === 'template' && !planning.loading && !planning.loadingError && !selectedTemplate

  useEffect(() => {
    if (missingTemplate) navigate({ view: 'templates' }, true)
  }, [missingTemplate, navigate])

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
        // Checklists não têm esses campos.
        quantity: Number(data.get('quantity') ?? 1),
        price: Number(data.get('price') ?? 0),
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
      setSuccessMessage(`Nome atualizado para ${name}.`)
    }

    if (dialog === 'list') {
      const id = await createList(name, String(data.get('listCategory') ?? ''), String(data.get('type') ?? 'MARKET') as ListType)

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
        // Checklists não têm esses campos.
        quantity: Number(data.get('quantity') ?? 1),
        price: Number(data.get('price') ?? 0),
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
        templateCount={templates.length}
        onSelectTemplate={() => {
          navigate({ view: 'templates' })
        }}
        isDashboard={view === 'dashboard'}
        onSelectDashboard={() => {
          navigate({ view: 'dashboard' })
        }}
      />
      <div className="min-w-0">
        <HomeHeader
          title={screenTitle(view, view === 'template' ? selectedTemplate?.name : selectedList?.name)}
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
                  categories={{ MARKET: categoriesFor('MARKET'), SHOPPING: categoriesFor('SHOPPING'), CHECKLIST: categoriesFor('CHECKLIST') }}
                  saved={categoryStore.saved}
                  onSaveOrder={(type, names) => planning.orderCategories(names, type)}
                  onCreate={(type, name) => planning.create('categories', name, type)}
                  onRename={async (type, current, name) => {
                    try {
                      renameCategory(categoriesFor(type), current, name)
                      const next = normalizeCategory(name)

                      await planning.change('categories', current, next, type)
                      reload()

                      return null
                    } catch (error) {
                      return error instanceof Error
                        ? error.message
                        : 'Não foi possível editar a categoria.'
                    }
                  }}
                  onRemove={async (type, category) => {
                    if (category === defaultCategory) return
                    await planning.change('categories', category, undefined, type)
                    reload()
                  }}
                />
              ) : view === 'dashboard' ? (
                <DashboardScreen
                  busy={busy}
                  initialLoading={loading && !hasLoaded}
                  lists={lists}
                  onListAction={changeListStatus}
                  templateCount={templates.length}
                  onOpenList={selectList}
                  onCreateList={() => setDialog('list')}
                  onDeleteList={setDeleteId}
                  onOpenTemplate={() => {
                    navigate({ view: 'templates' })
                  }}
                />
              ) : view === 'templates' ? (
                <TemplatesScreen
                  templates={templates}
                  onOpen={(templateId) => navigate({ view: 'template', templateId })}
                  onCreate={async (template) => {
                    const templateId = await planning.createTemplate(template)

                    navigate({ view: 'template', templateId })
                    setSuccessMessage(`Modelo ${template.name} criado.`)
                  }}
                />
              ) : selectedTemplate ? (
                <TemplateScreen
                  key={selectedTemplate.id}
                  listCategories={listCategories}
                  template={selectedTemplate}
                  saved={!planning.loadingError}
                  categories={categoriesFor(selectedTemplate.type)}
                  categoriesSaved={categoryStore.saved}
                  brands={brands}
                  brandsSaved={brandStore.saved}
                  onSaveItem={(item, id) => planning.saveItem(selectedTemplate, item, id)}
                  onSuccess={setSuccessMessage}
                  onRemoveItem={(id) => planning.removeItem(selectedTemplate, id)}
                  onRename={(name) => planning.renameTemplate(selectedTemplate, name)}
                  onDelete={async () => {
                    await planning.removeTemplate(selectedTemplate.id)
                    navigate({ view: 'templates' }, true)
                    setSuccessMessage(`Modelo ${selectedTemplate.name} excluído.`)
                  }}
                  onBack={() => navigate({ view: 'templates' })}
                  onGenerate={async (name, category) => {
                    const id = await createFromTemplate(selectedTemplate, name, category)

                    selectList(id)
                    setSuccessMessage(`Lista ${name} criada a partir do modelo.`)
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
                    setSuccessMessage(`${item?.name ?? 'Item'} removido da lista.`)
                  }}
                  applyAlternativeBrand={applyAlternativeBrand}
                  categoryOrder={categoriesFor(selectedType)}
                  templateItems={templates.filter((template) => template.type === selectedType).flatMap((template) => template.items)}
                  onQuickAdd={(product) => addItem(product)}
                  onIncreaseQuantity={(item) => editItem(item.id, { quantity: Math.min(item.quantity + 1, 999) })}
                />
              ) : null}
            </Suspense>
          </fieldset>
          <footer className="mt-8 flex flex-wrap justify-between gap-3 text-xs text-slate-500">
            <p>Feito para deixar sua rotina mais leve.</p>
            <p>
              {view === 'profile' ? 'ListaHub · Sua conta' : isTemplate && !planning.loadingError
                ? 'ListaHub · Modelos salvos na sua conta'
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
        listType={selectedType}
        categories={categoriesFor(selectedType)}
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
