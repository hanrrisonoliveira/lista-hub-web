import { useEffect, useState } from 'react'
import {
  defaultCategory,
  loadCategories,
  mergeCategories,
  normalizeCategory,
  saveCategories,
} from '../services/categoryStorage'

export function useCategories() {
  const [categories, setCategories] = useState(loadCategories)
  const [saved, setSaved] = useState(true)

  useEffect(() => {
    setSaved(saveCategories(categories))
  }, [categories])

  function createCategory(name: string): string {
    const normalized = normalizeCategory(name)

    if (!normalized || normalized.length > 80) return defaultCategory
    const existing = categories.find(
      (category) => category.toLocaleLowerCase('pt-BR') === normalized.toLocaleLowerCase('pt-BR'),
    )
    const category = existing ?? normalized

    setCategories((current) => mergeCategories([...current, category]))

    return category
  }

  return { categories, saved, createCategory, updateCategories: setCategories }
}
