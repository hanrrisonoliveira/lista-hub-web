import { Icon } from '../Icon'

interface PlanningCardsProps {
  purchased: number
  count: number
  budget: number
  total: number
  cartTotal: number
  onEditBudget: () => void
  readOnly?: boolean
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function PlanningCards({
  purchased,
  count,
  budget,
  total,
  cartTotal,
  onEditBudget,
  readOnly = false,
}: PlanningCardsProps) {
  const progress = count ? Math.round((purchased / count) * 100) : 0
  const budgetTotal = Math.max(total, cartTotal)
  const overBudget = budget > 0 && budgetTotal > budget

  return (
    <aside aria-label="Planejamento da compra" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">Como está sua compra?</h2>
          <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
            <Icon name="basket" className="size-4" />
          </span>
        </div>
        <div className="relative mx-auto my-6 flex size-36 items-center justify-center">
          <svg viewBox="0 0 120 120" className="absolute size-full -rotate-90" aria-hidden="true">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-brand-100)" strokeWidth="9" />
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="var(--color-brand-700)"
              strokeWidth="9"
              strokeDasharray={`${progress * 3.267} 326.7`}
              className="progress-fill"
              strokeLinecap={progress ? 'round' : 'butt'}
            />
          </svg>
          <div className="text-center">
            <p className="text-3xl font-extrabold text-brand-800">
              {progress}
              <span className="text-base">%</span>
            </p>
            <p className="mt-1 text-xs text-slate-600">comprado</p>
          </div>
        </div>
        <div
          role="progressbar"
          aria-label="Produtos comprados"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="sr-only"
        />
        <p className="text-center text-xs text-slate-600">
          {readOnly ? 'Compra finalizada. Quantidades preservadas.' : progress === 100
            ? 'Tudo no carrinho. Boa compra!'
            : 'Um item de cada vez. Você chega lá.'}
        </p>
        <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 text-xs text-slate-600">
          <span>{purchased} comprados</span>
          <span>{count - purchased} pendentes</span>
        </div>
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">De olho no orçamento</h2>
          <Icon name="wallet" className="text-brand-700" />
        </div>
        <div className="mt-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-600">Limite planejado</p>
            <p className="mt-1 text-xl font-bold tracking-tight">
              {budget ? currency.format(budget) : 'Ainda não definido'}
            </p>
          </div>
          {!readOnly && <button
            className="icon-button"
            aria-label="Editar limite do orçamento"
            onClick={onEditBudget}
          >
            <Icon name="edit" className="size-4" />
          </button>}
        </div>
        <dl className="mt-5 space-y-3 text-xs">
          <div className="flex justify-between text-slate-600">
            <dt>Total planejado</dt>
            <dd>{currency.format(total)}</dd>
          </div>
          <div className="flex justify-between text-slate-600">
            <dt>Já no carrinho</dt>
            <dd>{currency.format(cartTotal)}</dd>
          </div>
          <div
            className={`flex justify-between gap-2 rounded-lg p-3 font-semibold ${overBudget ? 'bg-amber-50 text-amber-900' : 'bg-brand-50 text-brand-900'}`}
          >
            <dt>
              {budget ? (overBudget ? 'Acima do limite' : 'Ainda disponível') : 'No seu ritmo'}
            </dt>
            <dd>{budget ? currency.format(Math.abs(budget - budgetTotal)) : 'Sem limite'}</dd>
          </div>
        </dl>
        {!budget && !readOnly && (
          <button
            onClick={onEditBudget}
            className="mt-3 min-h-11 text-sm font-semibold text-brand-800 underline decoration-brand-300 underline-offset-4"
          >
            Definir meu orçamento
          </button>
        )}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:col-span-2 xl:col-span-1">
        <p className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-brand-800">
          <Icon name="leaf" className="size-4" />
          COMPRA CONSCIENTE
        </p>
        <h2 className="mt-4 text-lg font-bold leading-7 text-slate-900">
          Uma lista pequena.
          <br />
          Uma grande diferença.
        </h2>
        <p className="mt-3 text-xs leading-6 text-brand-900">
          Confira a despensa antes de sair. Seu bolso agradece e o planeta também.
        </p>
        <div className="mt-5 flex items-center justify-between border-t border-brand-200 pt-4 text-xs font-medium text-brand-800">
          <span>Menos desperdício, mais cuidado.</span>
          <Icon name="leaf" className="size-4" />
        </div>
      </section>
    </aside>
  )
}
