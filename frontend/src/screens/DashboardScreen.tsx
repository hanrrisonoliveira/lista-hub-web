import { Icon } from '../components/Icon'
import { DashboardSkeleton } from '../components/DashboardSkeleton'
import { MobileAddButton } from '../components/MobileAddButton'
import { SummaryCard } from '../components/SummaryCard'
import { budgetEstimate } from '../services/purchaseQuantity'
import type { ShoppingList } from '../types/shopping'

interface DashboardScreenProps {
  initialLoading?: boolean
  lists: ShoppingList[]
  templateCount: number
  onOpenList: (id: string) => void
  onCreateList: () => void
  onOpenTemplate: () => void
  onDeleteList: (id: string) => void
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function DashboardScreen({
  initialLoading = false,
  lists,
  templateCount,
  onOpenList,
  onCreateList,
  onOpenTemplate,
  onDeleteList,
}: DashboardScreenProps) {
  const items = lists.flatMap((list) => list.items)
  const purchased = items.filter((item) => item.purchased).length
  const pending = items.length - purchased
  const total = lists.reduce((sum, list) => sum + budgetEstimate(list.items), 0)
  const overBudgetTotal = lists.reduce((sum, list) => {
    if (list.budget <= 0) return sum

    const estimate = budgetEstimate(list.items)

    return sum + Math.max(estimate - list.budget, 0)
  }, 0)
  const completed = lists.filter(
    (list) => list.items.length > 0 && list.items.every((item) => item.purchased),
  ).length

  return (
    <div className="mobile-action-screen space-y-6 sm:space-y-8">
      <MobileAddButton label="Criar lista" onClick={onCreateList} />
      <div className="page-heading">
        <div>
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-widest text-brand-700">
            <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
            SEU PLANEJAMENTO
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Suas compras, em ordem.
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Uma visão geral para planejar melhor o próximo mercado.
          </p>
        </div>
        <button className="primary-button hidden sm:inline-flex" onClick={onCreateList}>
          <Icon name="plus" />
          Nova lista
        </button>
      </div>
      <div aria-busy={initialLoading}>
        {initialLoading ? <DashboardSkeleton /> : <div className="space-y-6 sm:space-y-8">
          <section aria-label="Resumo de todas as compras" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            <SummaryCard
              label="Listas de compras"
              value={String(lists.length).padStart(1, '0')}
              detail={`${completed} concluídas · ${lists.length - completed} em planejamento`}
              variant="items"
            />
            <SummaryCard
              label="Produtos pendentes"
              value={String(pending).padStart(1, '0')}
              detail={`${purchased} comprados de ${items.length} produtos`}
              variant="purchased"
            />
            <SummaryCard
              label="Total estimado"
              value={currency.format(total)}
              detail="soma das listas, considerando o total já comprado"
              variant="total"
            />
            <SummaryCard
              label="Estimativa acima do orçamento"
              value={currency.format(overBudgetTotal)}
              detail="soma dos excedentes das listas com orçamento definido"
              variant="overBudget"
            />
          </section>
          <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_288px]">
            <section
              className="min-w-0"
              aria-labelledby="dashboard-lists-title"
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="dashboard-lists-title" className="text-xl font-bold">Suas listas</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Escolha uma lista e continue de onde parou.</p>
                </div>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                  {lists.length} {lists.length === 1 ? 'lista' : 'listas'}
                </span>
              </div>
              {lists.length === 0 ? (
                <div className="surface-panel px-5 py-12 text-center">
                  <Icon name="basket" className="mx-auto mb-4 size-10 text-brand-700" />
                  <h3 className="font-semibold">Comece seu planejamento</h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Crie uma lista para organizar sua próxima compra.
                  </p>
                  <button className="primary-button mt-5" onClick={onCreateList}>
                    <Icon name="plus" />
                    Criar primeira lista
                  </button>
                </div>
              ) : (
                <ul
                  id="dashboard-lists"
                  className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
                >
                  {lists.map((list) => {
                    const bought = list.items.filter((item) => item.purchased).length
                    const estimate = budgetEstimate(list.items)
                    const progress = list.items.length
                      ? Math.round((bought / list.items.length) * 100)
                      : 0
                    const status = !list.items.length
                      ? 'Sem produtos'
                      : progress === 100
                        ? 'Concluída'
                        : 'Em andamento'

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
                              <Icon name="basket" />
                            </span>
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${progress === 100 ? 'bg-brand-100 text-brand-800' : 'bg-accent-soft text-accent-ink'}`}>
                              {status}
                            </span>
                          </span>
                          <span className="w-full [overflow-wrap:anywhere] text-lg font-bold">{list.name}</span>
                          <span className="mt-2 text-xs text-slate-600">
                            {list.items.length} produtos · {bought} comprados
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
                          <span className="mt-2 text-xs text-slate-600">{progress}% concluído</span>
                          <span className="mt-5 flex w-full flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                            <span className="font-bold">{currency.format(estimate)}</span>
                            <span className="flex items-center gap-2 text-xs font-semibold text-brand-800">
                              Abrir lista
                              <Icon name="arrow" className="size-4" />
                            </span>
                          </span>
                          {list.budget > 0 && estimate > list.budget && (
                            <span className="mt-3 text-xs text-amber-900">
                              Estimativa acima do orçamento
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteList(list.id)}
                          aria-label={`Excluir lista ${list.name}`}
                          className="inline-flex min-h-11 items-center justify-center gap-2 self-end rounded-xl px-4 text-xs font-semibold text-slate-600 hover:bg-red-50 hover:text-red-800"
                        >
                          <Icon name="trash" className="size-4" />
                          Excluir lista
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
            <aside className="grid gap-4 sm:grid-cols-2 xl:sticky xl:top-6 xl:grid-cols-1" aria-label="Planejamento mensal">
              <section className="rounded-2xl bg-navigation p-6 text-white">
                <span className="inline-flex rounded-xl bg-white/10 p-3 text-accent">
                  <Icon name="list" />
                </span>
                <h2 className="mt-4 text-lg font-bold">Sua rotina, já planejada.</h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  Guarde os produtos que sempre fazem parte da sua rotina e use o modelo na próxima
                  compra.
                </p>
                <p className="mt-4 text-xs font-medium text-slate-300">
                  {templateCount} produtos na lista padrão mensal
                </p>
                <button className="mt-5 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-navigation hover:bg-amber-300 focus-visible:outline-accent" onClick={onOpenTemplate}>
                  Organizar lista padrão
                  <Icon name="arrow" className="size-4" />
                </button>
              </section>
              <section className="rounded-2xl border border-amber-200 bg-accent-soft p-6">
                <Icon name="wallet" className="text-accent-ink" />
                <h2 className="mt-3 font-bold">Antes de sair, confira a despensa.</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Planejar com o que você já tem ajuda a evitar compras repetidas e desperdício.
                </p>
              </section>
            </aside>
          </div>
        </div>}
      </div>
    </div>
  )
}
