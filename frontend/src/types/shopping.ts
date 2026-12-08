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

export interface ListSummary {
  itemCount: number
  purchasedCount: number
  plannedTotal: number
  spentTotal: number
}

export interface ShoppingList {
  id: string
  name: string
  category: string
  budget: number
  completedAt: string | null
  archivedAt: string | null
  /** False for closed lists from the list index: items stay empty until loaded. */
  itemsLoaded?: boolean
  /** Server totals, used while items are not loaded. */
  summary?: ListSummary
  items: ShoppingItem[]
}

export type RecurringItem = Omit<ShoppingItem, 'purchased' | 'purchasedQuantity'>

export interface MonthlyTemplate {
  name: string
  items: RecurringItem[]
}
