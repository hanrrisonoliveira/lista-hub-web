import { useEffect, useState } from 'react'
import { suggestionsApi } from '../services/suggestions'
import type { ListType, ProductSuggestion } from '../types/shopping'

/** Itens de listas anteriores do mesmo tipo. Em caso de falha, apenas os blocos de adição rápida ficam ocultos. */
export function useProductSuggestions(enabled: boolean, type?: ListType) {
  const [suggestions, setSuggestions] = useState<ProductSuggestion[]>([])

  useEffect(() => {
    if (!enabled) return
    let current = true

    suggestionsApi
      .all(type)
      .then(({ suggestions }) => {
        if (current) setSuggestions(suggestions)
      })
      .catch(() => {})

    return () => { current = false }
  }, [enabled, type])

  return suggestions
}
