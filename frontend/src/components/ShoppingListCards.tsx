import { useState } from 'react'
import { Icon } from './Icon'
import { CompleteListDialog } from './CompleteListDialog'
import { listSummary } from '../services/purchaseQuantity'
import { listStatus, listStatusLabel, type ListAction } from '../services/listLifecycle'
import { itemCountLabel, listTypeInfo } from '../services/listTypes'
import { listCategoryName } from '../services/listCategories'
import type { ShoppingList } from '../types/shopping'

interface ShoppingListCardsProps {
  lists: ShoppingList[]
  busy: boolean
  onOpenList: (id: string) => void
  onDeleteList: (id: string) => void
  onListAction: (id: string, action: ListAction) => Promise<void>
  className?: string
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function ShoppingListCards({ lists, busy, onOpenList, onDeleteList, onListAction, className = 'sm:grid-cols-2 xl:grid-cols-3' }: ShoppingListCardsProps) {
  const [completingId, setCompletingId] = useState<string | null>(null)
  const listToComplete = lists.find((list) => list.id === completingId) ?? null

  return (
    <>
      <ul className={`grid gap-4 ${className}`}>
        {lists.map((list) => {
          const summary = listSummary(list)
          const info = listTypeInfo(list.type)
          const bought = summary.purchasedCount
          const estimate = list.completedAt
            ? summary.spentTotal
            : Math.max(summary.plannedTotal, summary.spentTotal)
          const progress = summary.itemCount
            ? Math.round((bought / summary.itemCount) * 100)
            : 0
          const status = listStatusLabel[listStatus(list)]

          return (
            <li
              key={list.id}
              className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white"
            >
              <button
                className="list-card flex w-full flex-1 flex-col rounded-2xl p-5 text-left hover:bg-brand-50"
                onClick={() => onOpenList(list.id)}
                aria-label={`Abrir lista ${list.name}`}
              >
                <span className="mb-4 flex w-full flex-wrap items-center justify-between gap-3">
                  <span className="rounded-xl bg-slate-100 p-2 text-brand-700">
                    <Icon name={info.icon} />
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${progress === 100 ? 'bg-brand-100 text-brand-800' : 'bg-accent-soft text-accent-ink'}`}>
                    {status}
                  </span>
                </span>
                <span className="w-full [overflow-wrap:anywhere] text-lg font-bold">{list.name}</span>
                <span className="mt-2 w-full [overflow-wrap:anywhere] text-xs font-semibold text-brand-800">
                  {info.label} · {listCategoryName(list)}
                </span>
                <span className="mt-2 text-xs text-slate-600">
                  {itemCountLabel(info, summary.itemCount)} · {bought} {bought === 1 ? info.done : info.donePlural}
                </span>
                <span
                  className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
                  aria-hidden="true"
                >
                  <span
                    className="progress-fill block h-full rounded-full bg-brand-600"
                    style={{ width: `${progress}%` }}
                  />
                </span>
                <span className="mt-2 text-xs text-slate-600">{progress}% {info.done}{list.completedAt ? ` · ${summary.itemCount - bought} pendentes ao finalizar` : ''}</span>
                <span className="mt-5 flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                  {info.hasPrices
                    ? <span className="font-bold">{currency.format(estimate)} <span className="text-xs font-normal">{list.completedAt ? 'comprado' : 'estimado'}</span></span>
                    : <span className="font-bold">{summary.itemCount - bought} <span className="text-xs font-normal">{summary.itemCount - bought === 1 ? 'pendente' : 'pendentes'}</span></span>}
                  <span className="flex items-center gap-2 text-xs font-semibold text-brand-800">
                    Abrir lista
                    <Icon name="arrow" className="size-4" />
                  </span>
                </span>
                {!list.completedAt && list.budget > 0 && estimate > list.budget && (
                  <span className="mt-3 text-xs text-amber-900">
                    Estimativa acima do orçamento
                  </span>
                )}
              </button>
              <div
                role="group"
                aria-label={`Ações da lista ${list.name}`}
                className="flex items-stretch gap-2 border-t border-slate-100 px-3 py-2"
              >
                {!list.completedAt ? <button
                  type="button"
                  disabled={busy}
                  onClick={() => setCompletingId(list.id)}
                  aria-label={`Finalizar lista ${list.name}`}
                  className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-50"
                >
                  <Icon name="check" className="size-4" />
                  <span>Finalizar lista</span>
                </button> : <button
                  type="button"
                  disabled={busy}
                  className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-brand-800 hover:bg-brand-50"
                  aria-label={`${list.archivedAt ? 'Restaurar' : 'Arquivar'} lista ${list.name}`}
                  onClick={() => { void onListAction(list.id, list.archivedAt ? 'restore' : 'archive').catch(() => {}) }}
                >
                  <Icon name="archive" className="size-4" />
                  <span>{list.archivedAt ? 'Restaurar lista' : 'Arquivar lista'}</span>
                </button>}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDeleteList(list.id)}
                  aria-label={`Excluir lista ${list.name}`}
                  className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-800"
                >
                  <Icon name="trash" className="size-4" />
                  <span>Excluir lista</span>
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      {listToComplete && <CompleteListDialog
        list={listToComplete}
        busy={busy}
        onCancel={() => setCompletingId(null)}
        onConfirm={async () => {
          await onListAction(listToComplete.id, 'complete')
          setCompletingId(null)
        }}
      />}
    </>
  )
}
