import type { ListSummary, ShoppingItem, ShoppingList } from '../types/shopping.ts'

export function purchasedQuantity(item: ShoppingItem): number {
  return item.purchasedQuantity ?? (item.purchased ? item.quantity : 0)
}

export function budgetEstimate(items: ShoppingItem[]): number {
  const planned = items.reduce((sum, item) => sum + item.quantity * item.price, 0)
  const cart = items.reduce((sum, item) => sum + purchasedQuantity(item) * item.price, 0)

  return Math.max(planned, cart)
}

export function purchaseExcess(items: ShoppingItem[]) {
  return items.reduce((total, item) => {
    const extra = Math.max(purchasedQuantity(item) - item.quantity, 0)

    return { quantity: total.quantity + extra, amount: total.amount + extra * item.price }
  }, { quantity: 0, amount: 0 })
}

export function purchaseDetail(item: ShoppingItem): string {
  const bought = purchasedQuantity(item)
  const difference = item.quantity - bought

  if (bought === 0) return 'Pendente'
  if (difference > 0) return `Falta ${difference.toLocaleString('pt-BR')} un.`
  if (difference < 0) return `${(-difference).toLocaleString('pt-BR')} un. a mais`

  return 'Comprado'
}

/** Totals of a list, from its items or, when they are not loaded, from the server summary. */
export function listSummary(list: ShoppingList): ListSummary {
  if (list.itemsLoaded === false && list.summary) return list.summary

  return {
    itemCount: list.items.length,
    purchasedCount: list.items.filter((item) => item.purchased).length,
    plannedTotal: list.items.reduce((sum, item) => sum + item.quantity * item.price, 0),
    spentTotal: list.items.reduce((sum, item) => sum + purchasedQuantity(item) * item.price, 0),
  }
}
