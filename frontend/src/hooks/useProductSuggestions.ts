import { useEffect, useState } from 'react'
import { suggestionsApi } from '../services/suggestions'
import type { ProductSuggestion } from '../types/shopping'

/** Produtos de listas anteriores. Em caso de falha, apenas os blocos de adição rápida ficam ocultos. */
export function useProductSuggestions(enabled: boolean) {
  const [suggestions, setSuggestions] = useState<ProductSuggestion[]>([])

  useEffect(() => {
    if (!enabled) return
    let current = true

    suggestionsApi
      .all()
      .then(({ suggestions }) => {
        if (current) setSuggestions(suggestions)
      })
      .catch(() => {})

    return () => { current = false }
  }, [enabled])

  return suggestions
}
