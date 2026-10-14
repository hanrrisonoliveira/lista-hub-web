import type { ShoppingItem } from '../types/shopping.ts'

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
