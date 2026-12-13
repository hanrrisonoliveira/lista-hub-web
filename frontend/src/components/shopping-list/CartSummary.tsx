import { Icon } from '../Icon'
import type { ListTypeInfo } from '../../services/listTypes'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

interface CartSummaryProps {
  info: ListTypeInfo
  readOnly: boolean
  purchased: number
  count: number
  cartTotal: number
  estimate: number
  excess: { quantity: number; amount: number }
  budget: number
  onEditBudget: () => void
}

export function CartSummary({
  info, readOnly, purchased, count, cartTotal, estimate, excess, budget, onEditBudget,
}: CartSummaryProps) {
  const progress = count ? Math.round((purchased / count) * 100) : 0
  const overBudget = budget > 0 && estimate > budget

  return (
    <section aria-labelledby="cart-summary-title" className="rounded-2xl bg-navigation p-5 text-white sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm text-slate-300">
        <h2 id="cart-summary-title" className="font-sans text-sm font-semibold text-slate-200">
          {readOnly ? 'Total comprado' : 'No carrinho'}
        </h2>
        <span>{purchased} de {count} {count === 1 ? info.item : info.items}</span>
      </div>
      <p className="mt-1 font-display text-4xl font-extrabold tracking-tight tabular-nums">
        {currency.format(cartTotal)}
      </p>
      <div
        role="progressbar"
        aria-label="Itens comprados"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-4 h-2 overflow-hidden rounded-full bg-white/15"
      >
        <div className="progress-fill h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-slate-300">Total estimado</dt>
          <dd className="mt-0.5 font-semibold tabular-nums">{currency.format(estimate)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-300">Orçamento</dt>
          <dd className="flex items-center gap-1 font-semibold tabular-nums">
            {budget ? currency.format(budget) : 'Sem limite'}
            {!readOnly && (
              <button
                type="button"
                className="-my-2 inline-flex size-11 items-center justify-center rounded-xl text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-accent"
                aria-label={budget ? 'Editar limite do orçamento' : 'Definir limite do orçamento'}
                onClick={onEditBudget}
              >
                <Icon name="edit" className="size-4" />
              </button>
            )}
          </dd>
        </div>
        {budget > 0 && (
          <div>
            <dt className="text-xs text-slate-300">{overBudget ? 'Acima do limite' : 'Ainda disponível'}</dt>
            <dd className={`mt-0.5 font-semibold tabular-nums ${overBudget ? 'text-accent' : ''}`}>
              {currency.format(Math.abs(budget - estimate))}
            </dd>
          </div>
        )}
        {excess.amount > 0 && (
          <div>
            <dt className="text-xs text-slate-300">Além do planejado</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-accent">
              {currency.format(excess.amount)}
              <span className="ml-1 text-xs font-normal text-slate-300">
                ({excess.quantity.toLocaleString('pt-BR')} un.)
              </span>
            </dd>
          </div>
        )}
      </dl>
    </section>
  )
}
