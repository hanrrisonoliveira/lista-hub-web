export interface ShoppingItem {
  id: string
  name: string
  category: string
  brand?: string
  alternativeBrand?: string
  quantity: number
  price: number
  purchased: boolean
  purchasedQuantity?: number
}

export interface ShoppingList {
  id: string
  name: string
  category: string
  budget: number
  completedAt: string | null
  archivedAt: string | null
  items: ShoppingItem[]
}

export type RecurringItem = Omit<ShoppingItem, 'purchased' | 'purchasedQuantity'>

export interface MonthlyTemplate {
  name: string
  items: RecurringItem[]
}
