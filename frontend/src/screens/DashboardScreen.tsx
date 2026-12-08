import { useState } from 'react'
import { Icon } from '../components/Icon'
import { DashboardSkeleton } from '../components/dashboard/DashboardSkeleton'
import { ShoppingListCards } from '../components/ShoppingListCards'
import { MobileAddButton } from '../components/MobileAddButton'
import { SummaryCard } from '../components/SummaryCard'
import { ListCategoryFilter } from '../components/ListCategoryFilter'
import { filterListsByCategory } from '../services/listCategories'
import { budgetEstimate } from '../services/purchaseQuantity'
import { listStatus, type ListAction } from '../services/listLifecycle'
import type { ShoppingList } from '../types/shopping'

interface DashboardScreenProps {
  initialLoading?: boolean
  busy: boolean
  lists: ShoppingList[]
  templateCount: number
  onOpenList: (id: string) => void
  onCreateList: () => void
  onOpenTemplate: () => void
  onDeleteList: (id: string) => void
  onListAction: (id: string, action: ListAction) => Promise<void>
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function DashboardScreen({
  initialLoading = false,
  busy,
  lists: allLists,
  onListAction,
  templateCount,
  onOpenList,
  onCreateList,
  onOpenTemplate,
  onDeleteList,
}: DashboardScreenProps) {
  const [category, setCategory] = useState('')
  const activeLists = allLists.filter((list) => listStatus(list) === 'active')
  const lists = filterListsByCategory(activeLists, category)
  const items = lists.flatMap((list) => list.items)
  const purchased = items.filter((item) => item.purchased).length
  const pending = items.length - purchased
  const total = lists.reduce((sum, list) => sum + budgetEstimate(list.items), 0)
  const overBudgetTotal = lists.reduce((sum, list) => {
    if (list.budget <= 0) return sum

    const estimate = budgetEstimate(list.items)

    return sum + Math.max(estimate - list.budget, 0)
  }, 0)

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
          <ListCategoryFilter lists={activeLists} value={category} onChange={setCategory} />
          <section aria-label="Resumo de todas as compras" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            <SummaryCard
              label="Listas em andamento"
              value={String(lists.length).padStart(1, '0')}
              detail={category ? `da categoria ${category}` : 'listas abertas para continuar comprando'}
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
              detail="soma das listas em andamento"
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
                  <p className="mt-2 text-sm leading-6 text-slate-600">Escolha uma lista em andamento para continuar suas compras.</p>
                </div>
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600">
                  {lists.length} {lists.length === 1 ? 'lista' : 'listas'}
                </span>
              </div>
              {lists.length === 0 ? (
                <div className="surface-panel px-5 py-12 text-center">
                  <Icon name="basket" className="mx-auto mb-4 size-10 text-brand-700" />
                  <h3 className="font-semibold">{category ? 'Nenhuma lista nesta categoria' : 'Comece seu planejamento'}</h3>
                  <p className="mt-2 text-sm text-slate-600">{category ? 'Limpe o filtro para ver as outras listas em andamento.' : 'Crie uma lista para organizar sua próxima compra.'}</p>
                  <button className="primary-button mt-5" onClick={() => category ? setCategory('') : onCreateList()}>
                    <Icon name={category ? 'close' : 'plus'} /> {category ? 'Limpar filtro' : 'Criar lista'}
                  </button>
                </div>
              ) : <ShoppingListCards
                lists={lists}
                busy={busy}
                onOpenList={onOpenList}
                onDeleteList={onDeleteList}
                onListAction={onListAction}
                className="sm:grid-cols-2 2xl:grid-cols-3"
              />}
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
