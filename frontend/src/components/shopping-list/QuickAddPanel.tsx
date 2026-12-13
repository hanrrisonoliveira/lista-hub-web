import { useState } from 'react'
import { Icon } from '../Icon'
import type { ListTypeInfo } from '../../services/listTypes'
import type { QuickAddTile } from '../../services/suggestions'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const collapsedCount = 8

interface QuickAddPanelProps {
  info: ListTypeInfo
  tiles: QuickAddTile[]
  onAdd: (tile: QuickAddTile) => void
  onIncrease: (tile: QuickAddTile) => void
}

/** Um toque adiciona o produto; outro toque soma mais uma unidade. */
export function QuickAddPanel({ info, tiles, onAdd, onIncrease }: QuickAddPanelProps) {
  const [expanded, setExpanded] = useState(false)

  if (!tiles.length) return null
  const visible = expanded ? tiles : tiles.slice(0, collapsedCount)

  return (
    <section aria-labelledby="quick-add-title" className="mb-5">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 id="quick-add-title" className="text-lg font-bold">Adicionar rápido</h2>
          <p className="text-sm text-muted">{info.hasPrices ? 'Toque para adicionar. Toque de novo para somar mais uma unidade.' : 'Toque para adicionar à lista.'}</p>
        </div>
      </div>
      <ul id="quick-add-tiles" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {visible.map((tile) => {
          const item = tile.inList
          const label = item
            ? `${tile.product.name}: ${item.quantity} na lista. Adicionar mais uma unidade`
            : `Adicionar ${tile.product.name}`

          return (
            <li key={tile.key} className="min-w-0">
              <button
                type="button"
                aria-label={label}
                disabled={Boolean(item && item.quantity >= 999)}
                onClick={() => (item ? onIncrease(tile) : onAdd(tile))}
                className={`relative flex min-h-16 w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-colors active:scale-[0.98] disabled:opacity-60 ${
                  item ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-primary'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl font-display text-lg font-bold ${
                    item ? 'bg-primary text-on-primary' : 'bg-primary-soft text-primary'
                  }`}
                >
                  {item ? item.quantity : tile.product.name.trim().charAt(0).toLocaleUpperCase('pt-BR')}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold" title={tile.product.name}>{tile.product.name}</span>
                  <span className="block truncate text-xs text-muted">
                    {item ? 'Na lista' : tile.product.note || (info.hasPrices ? currency.format(tile.product.price) : tile.product.category)}
                  </span>
                </span>
                {item && <Icon name="plus" className="ml-auto size-4 text-primary" />}
              </button>
            </li>
          )
        })}
      </ul>
      {tiles.length > collapsedCount && (
        <button
          type="button"
          className="mt-2 min-h-11 rounded-xl px-2 text-sm font-semibold text-primary hover:bg-primary-soft"
          aria-expanded={expanded}
          aria-controls="quick-add-tiles"
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? 'Mostrar menos' : `Mostrar todos (${tiles.length})`}
        </button>
      )}
    </section>
  )
}
