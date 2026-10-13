import { useEffect, useState } from 'react'
import { replaceItemCategory } from '../services/categoryStorage'
import { replaceItemBrand } from '../services/brandStorage'
import { loadMonthlyTemplate, saveMonthlyTemplate } from '../services/monthlyTemplateStorage'
import type { RecurringItem } from '../types/shopping'

export function useMonthlyTemplate() {
  const [template, setTemplate] = useState(loadMonthlyTemplate)
  const [saved, setSaved] = useState(true)

  useEffect(() => {
    setSaved(saveMonthlyTemplate(template))
  }, [template])

  function saveItem(item: Omit<RecurringItem, 'id'>, id?: string) {
    setTemplate((current) => ({
      ...current,
      items: id
        ? current.items.map((existing) => (existing.id === id ? { ...item, id } : existing))
        : [...current.items, { ...item, id: crypto.randomUUID() }],
    }))
  }

  function removeItem(id: string) {
    setTemplate((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== id),
    }))
  }

  function replaceCategory(current: string, next: string) {
    setTemplate((existing) => ({
      ...existing,
      items: replaceItemCategory(existing.items, current, next),
    }))
  }

  function replaceBrand(current: string, next?: string) {
    setTemplate((existing) => ({
      ...existing,
      items: replaceItemBrand(existing.items, current, next),
    }))
  }

  return { template, saved, saveItem, removeItem, replaceCategory, replaceBrand }
}
