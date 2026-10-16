import { useState } from 'react'
import { MobileAddButton } from '../components/MobileAddButton'
import { Icon } from '../components/Icon'
import { SummaryCard } from '../components/SummaryCard'
import { PlanningCards } from '../components/home/PlanningCards'
import { CompleteListDialog } from '../components/CompleteListDialog'
import { listStatus, listStatusLabel, type ListAction } from '../services/listLifecycle'
import { listCategoryName } from '../services/listCategories'
import type { DialogMode } from '../components/home/ShoppingDialog'
import { groupItemsByCategory } from '../services/categoryStorage'
import { purchasedQuantity, purchaseDetail, purchaseExcess, budgetEstimate } from '../services/purchaseQuantity'
import type { ShoppingList } from '../types/shopping'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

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
}

export function ShoppingListScreen({
  selectedList, onOpenDialog, onDeleteList, onEditItem, onEditPurchase, onBack, onAnnounce,
  toggleItem, removeItem, applyAlternativeBrand, busy, onListAction,
}: ShoppingListScreenProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [confirmComplete, setConfirmComplete] = useState(false)
  const readOnly = Boolean(selectedList.completedAt)
  const status = listStatus(selectedList)
  const items = selectedList.items
  const purchased = items.filter((item) => item.purchased).length
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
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
    <div className="mobile-action-screen">
      <div className="page-heading mb-6">
        <div>
          <p className="mb-3 text-[11px] font-bold tracking-[0.18em] text-brand-700">
            SUA LISTA DE COMPRAS
          </p>
          <h1 className="[overflow-wrap:anywhere] text-3xl font-extrabold tracking-tight sm:text-4xl">
            {selectedList.name}
          </h1>
          <p className="mt-3 [overflow-wrap:anywhere] text-sm font-semibold text-brand-800">
            Categoria: {listCategoryName(selectedList)}
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-600 sm:text-base">
            Planeje com calma. Leve só o que precisa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!readOnly && <button
            type="button"
            className="icon-button"
            aria-label="Editar nome e categoria da lista"
            onClick={() => onOpenDialog('rename-list')}
          >
            <Icon name="edit" />
          </button>}
          <button
            type="button"
            onClick={() => onDeleteList(selectedList.id)}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-800"
          >
            <Icon name="trash" />
            Excluir lista
          </button>
          <button
            className="secondary-button hidden hover:border-brand-700 hover:bg-brand-700 hover:text-white sm:inline-flex"
            onClick={onBack}
          >
            <Icon name="arrow" className="rotate-180" />
            Voltar à visão geral
          </button>
        </div>
      </div>
      <section aria-label="Situação da lista" className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-brand-50 p-5">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-bold text-brand-900">
            <Icon name={status === 'archived' ? 'archive' : status === 'completed' ? 'check' : 'basket'} />
            {listStatusLabel[status]}
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            {readOnly
              ? `${items.length - purchased} ${items.length - purchased === 1 ? 'produto pendente preservado' : 'produtos pendentes preservados'}. ${selectedList.archivedAt ? 'Restaure a lista para voltar às finalizadas.' : 'Reabra para continuar comprando ou arquive para guardar o histórico.'}`
              : 'Você pode finalizar a compra mesmo sem comprar todos os produtos.'}
          </p>
          {selectedList.completedAt && <p className="mt-2 text-xs text-slate-600">
            Finalizada em {new Date(selectedList.completedAt).toLocaleDateString('pt-BR')}
            {selectedList.archivedAt && ` · Arquivada em ${new Date(selectedList.archivedAt).toLocaleDateString('pt-BR')}`}
          </p>}
        </div>
        <div className="flex flex-wrap gap-3">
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
      <section aria-label="Resumo da lista" className="mb-6 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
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
          label={readOnly ? 'Total comprado' : 'Total estimado'}
          value={currency.format(readOnly ? cartTotal : estimate)}
          detail={readOnly ? 'valor dos produtos efetivamente comprados' : 'considerando o total já comprado'}
          variant="total"
        />
        <SummaryCard
          label="Comprado além do planejado"
          value={currency.format(excess.amount)}
          detail={`${excess.quantity.toLocaleString('pt-BR')} ${excess.quantity === 1 ? 'unidade comprada' : 'unidades compradas'} a mais`}
          variant="overBudget"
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
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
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
              {!readOnly && <button className="primary-button hidden sm:inline-flex" onClick={() => onOpenDialogAndReset('item')}>
                <Icon name="plus" />
                Adicionar item
              </button>}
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
            className="flex flex-wrap gap-x-4 border-b border-slate-200 px-5 sm:gap-6 sm:px-6"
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
                className={`flex min-h-12 items-center gap-2 border-b-2 text-xs font-semibold sm:text-sm ${filter === tab.key ? 'border-brand-700 text-brand-800' : 'border-transparent text-slate-600 hover:text-brand-800'}`}
              >
                {tab.label}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs ${filter === tab.key ? 'bg-brand-100' : 'bg-slate-100'}`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          {items.length === 0 ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center px-5 py-10 text-center sm:min-h-[410px]">
              <div className="relative mb-6">
                <div className="flex size-24 items-center justify-center rounded-[28px] bg-brand-100 text-brand-700">
                  <Icon name="basket" className="size-12" />
                </div>
                <span className="absolute -right-3 -top-2 flex size-9 items-center justify-center rounded-xl border-4 border-white bg-slate-200 text-slate-800">
                  <Icon name="plus" className="size-4" />
                </span>
                <span
                  className="absolute -bottom-2 -left-3 size-5 rounded-full border-4 border-white bg-brand-300"
                  aria-hidden="true"
                />
              </div>
              <p className="mb-2 text-xs font-bold tracking-widest text-brand-700">
                {readOnly ? 'HISTÓRICO DA COMPRA' : 'TUDO COMEÇA COM O PRIMEIRO ITEM'}
              </p>
              <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
                {readOnly ? 'Lista finalizada sem produtos' : 'Uma lista cheia de possibilidades'}
              </h3>
              <p className="mt-3 max-w-xs text-sm leading-6 text-slate-600">
                {readOnly ? 'Nenhum produto foi registrado nesta compra. Reabra a lista se quiser adicionar produtos.' : 'Do café da manhã ao jantar: anote o que falta e deixe o resto com a sua lista.'}
              </p>
              {!readOnly && <button className="primary-button mt-6" onClick={() => onOpenDialogAndReset('item')}>
                <Icon name="plus" />
                Adicionar primeiro item
              </button>}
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
                  <h3 className="break-words rounded-lg bg-brand-50 px-3 py-2 text-sm font-bold text-brand-800">
                    {group.category} · {group.items.length}
                  </h3>
                  <ul className="divide-y divide-slate-100">
                    {group.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                      >
                        <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={item.purchased}
                            disabled={readOnly}
                            onChange={() => {
                              void toggleItem(item.id).then(() => {
                                onAnnounce(
                                  `${item.name} ${item.purchased ? 'marcado como pendente' : 'marcado como comprado'}.`,
                                )
                              }).catch(() => {})
                            }}
                            className="size-5 shrink-0 accent-brand-700"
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
                              Planejado: {item.quantity} × {currency.format(item.price)}
                              <span className="ml-2">
                                {purchaseDetail(item)}
                              </span>
                            </span>
                          </span>
                        </label>
                        <div className="flex w-full flex-wrap items-center justify-end gap-2 text-right sm:w-auto sm:max-w-[45%] sm:flex-col sm:items-end">
                          {readOnly ? <span className="px-3 py-2 text-xs text-slate-600">
                            Comprado: {purchasedQuantity(item).toLocaleString('pt-BR')} un.
                          </span> : <button
                            type="button"
                            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                            aria-label={`Ajustar quantidade comprada de ${item.name}: ${purchasedQuantity(item)} unidades`}
                            onClick={() => onEditPurchase(item.id)}
                          >
                            Comprado: {purchasedQuantity(item).toLocaleString('pt-BR')} un.
                            <Icon name="edit" className="size-4" />
                          </button>}
                          {!readOnly && <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="icon-button"
                              aria-label={`Editar ${item.name}`}
                              onClick={() => onEditItem(item.id)}
                            >
                              <Icon name="edit" />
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
                          </div>}
                          {!readOnly && item.alternativeBrand && !item.purchased && (
                            <button
                              type="button"
                              className="min-h-11 break-words rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-50"
                              aria-label={`Usar a marca ${item.alternativeBrand} para ${item.name}`}
                              onClick={() => {
                                void applyAlternativeBrand(item.id).then(() => {
                                  onAnnounce(
                                    `Marca de ${item.name} alterada para ${item.alternativeBrand}.`,
                                  )
                                }).catch(() => {})
                              }}
                            >
                              Usar {item.alternativeBrand}
                            </button>
                          )}
                          <span className="shrink-0 text-sm font-semibold">
                            {currency.format(item.price * (readOnly ? purchasedQuantity(item) : purchasedQuantity(item) > 0 ? purchasedQuantity(item) : item.quantity))}
                            <span className="mt-1 block text-xs font-normal text-slate-600">
                              {readOnly ? 'comprado' : purchasedQuantity(item) > 0 ? 'no carrinho' : 'planejado'}
                            </span>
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
              <Icon name="check" className="size-4 text-brand-700" />
              {purchased} de {items.length} produtos comprados
            </span>
            <span className="flex flex-wrap gap-x-4 gap-y-2">
              <span>
                <strong className="text-slate-900">{currency.format(readOnly ? cartTotal : estimate)}</strong> {readOnly ? 'total comprado' : 'total estimado'}
              </span>
              <span>
                <strong className="text-amber-900">{currency.format(excess.amount)}</strong> comprado em excesso
              </span>
            </span>
          </footer>
        </section>
        <PlanningCards
          purchased={purchased}
          count={items.length}
          budget={selectedList.budget}
          total={total}
          cartTotal={cartTotal}
          onEditBudget={() => onOpenDialog('budget')}
          readOnly={readOnly}
        />
      </div>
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
