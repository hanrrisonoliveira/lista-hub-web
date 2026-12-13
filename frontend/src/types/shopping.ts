/** Mercado, outras compras ou checklist sem preços. Definido na criação da lista. */
export type ListType = 'MARKET' | 'SHOPPING' | 'CHECKLIST'

export interface ShoppingItem {
  id: string
  name: string
  category: string
  brand?: string
  alternativeBrand?: string
  /** Detalhe curto opcional, como "integral" ou "2 kg". */
  note?: string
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
  type: ListType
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

export interface ListTemplate {
  id: string
  name: string
  type: ListType
  items: RecurringItem[]
}

export type NewTemplate = Pick<ListTemplate, 'name' | 'type'> & { items: Omit<RecurringItem, 'id'>[] }

/** Produto já comprado pela conta, com os dados do último uso. */
export interface ProductSuggestion extends Omit<RecurringItem, 'id'> {
  uses: number
  lastUsedAt: string
}
