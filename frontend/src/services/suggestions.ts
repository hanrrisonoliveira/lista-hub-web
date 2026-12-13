import type { ListType, ProductSuggestion, RecurringItem, ShoppingItem } from '../types/shopping'

import { apiRequest } from './api.ts'

export const suggestionsApi = {
  all: (type: ListType = 'MARKET') => apiRequest<{ suggestions: ProductSuggestion[] }>(type === 'MARKET' ? 'suggestions' : `suggestions?type=${type}`),
}

export type QuickProduct = Omit<RecurringItem, 'id'>

export interface QuickAddTile {
  key: string
  product: QuickProduct
  /** Em quantas listas o produto apareceu; zero quando vem apenas de um modelo. */
  uses: number
  /** O produto que já está na lista atual, se houver. */
  inList?: ShoppingItem
}

const productKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR')

/**
 * Monta os blocos do "Adicionar rápido": primeiro os produtos já comprados (os
 * mais frequentes antes), depois os dos modelos nunca comprados. Os blocos
 * de produtos que já estão na lista apontam para o item, para que o toque
 * aumente a quantidade.
 */
export function buildQuickAddTiles(
  suggestions: ProductSuggestion[],
  templateItems: RecurringItem[],
  listItems: ShoppingItem[],
): QuickAddTile[] {
  const onList = new Map<string, ShoppingItem>()

  for (const item of listItems) {
    const key = productKey(item.name)

    if (!onList.has(key)) onList.set(key, item)
  }

  const tiles = new Map<string, QuickAddTile>()
  const sources: { product: QuickProduct; uses: number }[] = [
    ...suggestions.map(({ uses, lastUsedAt: _lastUsedAt, ...product }) => ({ product, uses })),
    ...templateItems.map(({ id: _id, ...product }) => ({ product, uses: 0 })),
  ]

  for (const { product, uses } of sources) {
    const key = productKey(product.name)

    if (!key || tiles.has(key)) continue
    tiles.set(key, { key, product, uses, inList: onList.get(key) })
  }

  return [...tiles.values()]
}
