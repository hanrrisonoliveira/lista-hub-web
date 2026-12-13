import { useState } from 'react'
import { MobileAddButton } from '../components/MobileAddButton'
import { Icon } from '../components/Icon'
import { CompleteListDialog } from '../components/CompleteListDialog'
import { CartSummary } from '../components/shopping-list/CartSummary'
import { ChecklistSummary } from '../components/shopping-list/ChecklistSummary'
import { ListHeader } from '../components/shopping-list/ListHeader'
import { ShoppingItemRow } from '../components/shopping-list/ShoppingItemRow'
import { QuickAddPanel } from '../components/shopping-list/QuickAddPanel'
import { useProductSuggestions } from '../hooks/useProductSuggestions'
import { buildQuickAddTiles, type QuickProduct } from '../services/suggestions'
import { listStatus, type ListAction } from '../services/listLifecycle'
import type { DialogMode } from '../components/home/ShoppingDialog'
import { listTypeInfo } from '../services/listTypes'
import { groupItemsByCategory } from '../services/categoryNames'
import { purchasedQuantity, purchaseExcess, budgetEstimate } from '../services/purchaseQuantity'
import type { ListType, RecurringItem, ShoppingItem, ShoppingList } from '../types/shopping'

type Filter = 'all' | 'pending' | 'purchased'

interface ShoppingListScreenProps {
  selectedList: ShoppingList
  busy: boolean
  onListAction: (id: string, action: ListAction) => Promise<void>
  onOpenDialog: (mode: DialogMode) => void
  onDeleteList: (id: string) => void
  onEditItem: (id: string) => void
  onEditPurchase: (id: string) => void
  onBack: () => void
  onAnnounce: (message: string) => void
  toggleItem: (id: string) => Promise<void>
  removeItem: (id: string) => Promise<void>
  applyAlternativeBrand: (id: string) => Promise<void>
  /** Ordem salva para as categorias deste tipo de lista. */
  categoryOrder: string[]
  templateItems: RecurringItem[]
  onQuickAdd: (product: QuickProduct) => Promise<void>
  onIncreaseQuantity: (item: ShoppingItem) => Promise<void>
}

const emptyHint: Record<ListType, string> = {
  MARKET: 'Do café da manhã ao jantar: anote o que falta e deixe o resto com a sua lista.',
  SHOPPING: 'Anote o que precisa comprar, com quantidade e preço, e acompanhe o total.',
  CHECKLIST: 'Anote o que precisa ser feito e marque cada item quando terminar.',
}

export function ShoppingListScreen({
  selectedList, onOpenDialog, onDeleteList, onEditItem, onEditPurchase, onBack, onAnnounce,
  toggleItem, removeItem, applyAlternativeBrand, busy, onListAction,
  categoryOrder, templateItems, onQuickAdd, onIncreaseQuantity,
}: ShoppingListScreenProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [confirmComplete, setConfirmComplete] = useState(false)
  const info = listTypeInfo(selectedList.type)
  const readOnly = Boolean(selectedList.completedAt)
  const status = listStatus(selectedList)
  const items = selectedList.items
  const suggestions = useProductSuggestions(!readOnly, info.type)
  const quickTiles = readOnly ? [] : buildQuickAddTiles(suggestions, templateItems, items)
    // Checklists não têm quantidade: o que já está na lista não precisa de atalho.
    .filter((tile) => info.hasPrices || !tile.inList)
  const purchased = items.filter((item) => item.purchased).length
  const estimate = budgetEstimate(items)
  const excess = purchaseExcess(items)
  const cartTotal = items.reduce(
    (sum, item) => sum + item.price * purchasedQuantity(item), 0,
  )
  const visibleItems = items.filter((item) =>
    item.name.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR')) &&
    (filter === 'all' || (filter === 'purchased' ? item.purchased : !item.purchased)),
  )

  function onOpenDialogAndReset(mode: DialogMode) {
    if (mode === 'item') {
      setQuery('')
      setFilter('all')
    }

    onOpenDialog(mode)
  }

  return (
    <div className="mobile-action-screen mx-auto max-w-4xl">
      <ListHeader
        list={selectedList}
        readOnly={readOnly}
        onRename={() => onOpenDialog('rename-list')}
        onDelete={() => onDeleteList(selectedList.id)}
        onBack={onBack}
      />
      {info.hasPrices ? <CartSummary
        info={info}
        readOnly={readOnly}
        purchased={purchased}
        count={items.length}
        cartTotal={cartTotal}
        estimate={estimate}
        excess={excess}
        budget={selectedList.budget}
        onEditBudget={() => onOpenDialog('budget')}
      /> : <ChecklistSummary done={purchased} count={items.length} />}
      <section aria-label="Situação da lista" className="my-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 text-sm leading-6 text-muted">
          <p>
            {readOnly
              ? `${items.length - purchased} ${items.length - purchased === 1 ? `${info.item} pendente preservado` : `${info.items} pendentes preservados`}. ${selectedList.archivedAt ? 'Restaure a lista para voltar às finalizadas.' : 'Reabra para continuar ou arquive para guardar o histórico.'}`
              : info.hasPrices ? `Você pode finalizar a compra mesmo sem comprar todos os ${info.items}.` : 'Você pode finalizar a lista mesmo com itens pendentes.'}
          </p>
          {selectedList.completedAt && <p className="text-xs">
            Finalizada em {new Date(selectedList.completedAt).toLocaleDateString('pt-BR')}
            {selectedList.archivedAt && ` · Arquivada em ${new Date(selectedList.archivedAt).toLocaleDateString('pt-BR')}`}
          </p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {status === 'active' ? (
            <button type="button" className="secondary-button" disabled={busy} onClick={() => setConfirmComplete(true)}>
              <Icon name="check" /> Finalizar lista
            </button>
          ) : status === 'archived' ? (
            <button type="button" className="primary-button" disabled={busy} onClick={() => { void onListAction(selectedList.id, 'restore').catch(() => {}) }}>
              {busy ? 'Restaurando…' : 'Restaurar lista'}
            </button>
          ) : <>
            <button type="button" className="secondary-button" disabled={busy} onClick={() => { void onListAction(selectedList.id, 'reopen').catch(() => {}) }}>
              Reabrir lista
            </button>
            <button type="button" className="primary-button" disabled={busy} onClick={() => { void onListAction(selectedList.id, 'archive').catch(() => {}) }}>
              <Icon name="archive" /> {busy ? 'Arquivando…' : 'Arquivar lista'}
            </button>
          </>}
        </div>
      </section>
      <QuickAddPanel
        info={info}
        tiles={quickTiles}
        onAdd={(tile) => {
          void onQuickAdd(tile.product).then(() => {
            onAnnounce(`${tile.product.name} adicionado à lista.`)
          }).catch(() => {})
        }}
        onIncrease={(tile) => {
          if (!tile.inList) return
          const item = tile.inList

          void onIncreaseQuantity(item).then(() => {
            onAnnounce(`${item.name}: ${item.quantity + 1} na lista.`)
          }).catch(() => {})
        }}
      />
      <section aria-labelledby="list-products-title" className="surface-panel overflow-hidden">
        <h2 id="list-products-title" className="sr-only">Itens da lista</h2>
        <div className="flex flex-col gap-3 p-4 sm:p-5">
          <div className="flex gap-3">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Buscar nesta lista</span>
              <Icon name="search" className="absolute left-4 top-3.5 text-muted" />
              <input
                className="field pl-12"
                type="search"
                autoComplete="off"
                placeholder="Buscar na lista…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            {!readOnly && <button type="button" className="primary-button hidden sm:inline-flex" onClick={() => onOpenDialogAndReset('item')}>
              <Icon name="plus" />
              Adicionar item
            </button>}
          </div>
          <div role="group" aria-label="Filtrar itens" className="flex flex-wrap gap-2">
            {(
              [
                { key: 'all', label: 'Todos', count: items.length },
                { key: 'pending', label: 'Pendentes', count: items.length - purchased },
                { key: 'purchased', label: info.hasPrices ? 'Comprados' : 'Feitos', count: purchased },
              ] as const
            ).map((tab) => (
              <button
                type="button"
                key={tab.key}
                aria-pressed={filter === tab.key}
                onClick={() => setFilter(tab.key)}
                className="filter-chip"
              >
                {tab.label}
                <span className="tabular-nums opacity-80">{tab.count}</span>
              </button>
            ))}
          </div>
        </div>
        {items.length === 0 ? (
          <div className="flex min-h-80 flex-col items-center justify-center border-t border-line px-5 py-10 text-center">
            <span className="mb-5 flex size-20 items-center justify-center rounded-3xl bg-primary-soft text-primary">
              <Icon name={info.icon} className="size-10" />
            </span>
            <h3 className="text-xl font-bold sm:text-2xl">
              {readOnly ? `Lista finalizada sem ${info.items}` : 'Tudo começa com o primeiro item'}
            </h3>
            <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
              {readOnly ? 'Nada foi registrado nesta lista. Reabra se quiser adicionar itens.' : emptyHint[info.type]}
            </p>
            {!readOnly && <button type="button" className="primary-button mt-6" onClick={() => onOpenDialogAndReset('item')}>
              <Icon name="plus" />
              Adicionar primeiro item
            </button>}
          </div>
        ) : visibleItems.length === 0 ? (
          <p className="border-t border-line px-6 py-16 text-center text-muted">
            Nada encontrado neste filtro.
          </p>
        ) : (
          <div className="border-t border-line px-3 pb-2 sm:px-4">
            {groupItemsByCategory(visibleItems, categoryOrder).map((group) => (
              <section key={group.category} aria-label={group.category}>
                <h3 className="flex justify-between gap-3 px-2 pb-1 pt-4 font-sans text-sm font-semibold text-muted">
                  <span className="break-words">{group.category}</span>
                  <span className="shrink-0 tabular-nums">
                    {group.items.filter((item) => item.purchased).length}/{group.items.length}
                  </span>
                </h3>
                <ul className="divide-y divide-line">
                  {group.items.map((item) => (
                    <ShoppingItemRow
                      key={item.id}
                      info={info}
                      item={item}
                      readOnly={readOnly}
                      onToggle={() => {
                        void toggleItem(item.id).then(() => {
                          onAnnounce(`${item.name} ${item.purchased ? 'marcado como pendente' : `marcado como ${info.done}`}.`)
                        }).catch(() => {})
                      }}
                      onEditPurchase={() => onEditPurchase(item.id)}
                      onEdit={() => onEditItem(item.id)}
                      onRemove={() => {
                        void removeItem(item.id).catch(() => {})
                      }}
                      onUseAlternative={() => {
                        void applyAlternativeBrand(item.id).then(() => {
                          onAnnounce(`Marca de ${item.name} alterada para ${item.alternativeBrand}.`)
                        }).catch(() => {})
                      }}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>
      {!readOnly && <MobileAddButton label="Adicionar item" onClick={() => onOpenDialogAndReset('item')} />}
      {confirmComplete && <CompleteListDialog
        list={selectedList}
        busy={busy}
        onCancel={() => setConfirmComplete(false)}
        onConfirm={async () => {
          await onListAction(selectedList.id, 'complete')
          setConfirmComplete(false)
        }}
      />}
    </div>
  )
}
