import { Icon } from '../Icon'
import type { ListTypeInfo } from '../../services/listTypes'
import { purchasedQuantity, purchaseDetail } from '../../services/purchaseQuantity'
import type { ShoppingItem } from '../../types/shopping'

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

interface ShoppingItemRowProps {
  info: ListTypeInfo
  item: ShoppingItem
  readOnly: boolean
  onToggle: () => void
  onEditPurchase: () => void
  onEdit: () => void
  onRemove: () => void
  onUseAlternative: () => void
}

export function ShoppingItemRow({
  info, item, readOnly, onToggle, onEditPurchase, onEdit, onRemove, onUseAlternative,
}: ShoppingItemRowProps) {
  const bought = purchasedQuantity(item)
  const checkId = `item-check-${item.id}`
  const shownQuantity = readOnly || bought > 0 ? bought : item.quantity
  const actions = !readOnly && (
    <span className={`ml-auto flex shrink-0 items-center ${info.hasPrices ? '' : '-mt-2'}`}>
      <button type="button" className="icon-button" aria-label={`Editar ${item.name}`} onClick={onEdit}>
        <Icon name="edit" />
      </button>
      <button
        type="button"
        className="icon-button hover:bg-red-50 hover:text-red-800"
        aria-label={`Remover ${item.name}`}
        onClick={onRemove}
      >
        <Icon name="trash" />
      </button>
    </span>
  )

  return (
    <li className="flex gap-2 py-3">
      <span className="flex size-11 shrink-0 items-center justify-center">
        <input
          id={checkId}
          type="checkbox"
          className="item-check"
          checked={item.purchased}
          disabled={readOnly}
          onChange={onToggle}
        />
      </span>
      <div className="min-w-0 flex-1 pt-2">
        <div className="flex items-start justify-between gap-3">
          <label htmlFor={checkId} className={`min-w-0 ${readOnly ? '' : 'cursor-pointer'}`}>
            <span className={`block break-words font-semibold ${item.purchased ? 'text-muted line-through' : ''}`}>
              {item.name}
            </span>
            {item.note && <span className="block break-words text-sm text-muted">{item.note}</span>}
            {info.hasPrices && <span className="mt-0.5 block text-xs leading-5 text-muted">
              {item.brand && <span className="block break-words">Marca: {item.brand}</span>}
              {item.alternativeBrand && <span className="block break-words">Alternativa: {item.alternativeBrand}</span>}
              <span className="block">
                Planejado: {item.quantity} × {currency.format(item.price)}
                <span className="ml-2">{purchaseDetail(item)}</span>
              </span>
            </span>}
          </label>
          {info.hasPrices ? <p className={`shrink-0 text-right font-semibold tabular-nums ${item.purchased ? 'text-muted' : ''}`}>
            {currency.format(item.price * shownQuantity)}
            <span className="block text-xs font-normal text-muted">
              {readOnly ? 'comprado' : bought > 0 ? 'no carrinho' : 'planejado'}
            </span>
          </p> : actions}
        </div>
        {info.hasPrices && <div className="mt-1 flex flex-wrap items-center gap-1">
          {readOnly ? (
            <span className="py-2 text-xs text-muted">Comprado: {bought.toLocaleString('pt-BR')} un.</span>
          ) : (
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-xs font-semibold text-primary hover:bg-primary-soft"
              aria-label={`Ajustar quantidade comprada de ${item.name}: ${bought} unidades`}
              onClick={onEditPurchase}
            >
              Comprado: {bought.toLocaleString('pt-BR')} un.
              <Icon name="edit" className="size-4" />
            </button>
          )}
          {!readOnly && item.alternativeBrand && !item.purchased && (
            <button
              type="button"
              className="min-h-11 break-words rounded-xl px-2 text-xs font-semibold text-primary hover:bg-primary-soft"
              aria-label={`Usar a marca ${item.alternativeBrand} para ${item.name}`}
              onClick={onUseAlternative}
            >
              Usar {item.alternativeBrand}
            </button>
          )}
          {actions}
        </div>}
      </div>
    </li>
  )
}
