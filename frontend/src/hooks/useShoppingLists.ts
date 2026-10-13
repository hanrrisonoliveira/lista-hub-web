import { useState } from 'react'
import { replaceItemCategory } from '../services/categoryStorage'
import { swapProductBrand } from '../services/productBrands'
import { replaceItemBrand } from '../services/brandStorage'
import type { MonthlyTemplate, ShoppingItem, ShoppingList } from '../types/shopping'

export function useShoppingLists() {
  const [lists, setLists] = useState<ShoppingList[]>([
    { id: 'weekly', name: 'Compras da semana', budget: 0, items: [] },
  ])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selectedList = lists.find((list) => list.id === selectedId) ?? null

  function updateList(update: (list: ShoppingList) => ShoppingList) {
    setLists((current) => current.map((list) => (list.id === selectedId ? update(list) : list)))
  }

  function createList(name: string) {
    const id = crypto.randomUUID()
    setLists((current) => [...current, { id, name, budget: 0, items: [] }])
    setSelectedId(id)
  }

  function addItem(item: Omit<ShoppingItem, 'id' | 'purchased'>) {
    updateList((list) => ({
      ...list,
      items: [...list.items, { ...item, id: crypto.randomUUID(), purchased: false }],
    }))
  }

  function createFromTemplate(template: MonthlyTemplate, name: string) {
    const id = crypto.randomUUID()
    const list: ShoppingList = {
      id,
      name,
      budget: 0,
      items: template.items.map((item) => ({ ...item, id: crypto.randomUUID(), purchased: false })),
    }
    setLists((current) => [...current, list])
    setSelectedId(id)
  }

  function toggleItem(id: string) {
    updateList((list) => ({
      ...list,
      items: list.items.map((item) =>
        item.id === id ? { ...item, purchased: !item.purchased } : item,
      ),
    }))
  }

  function renameItem(id: string, name: string) {
    const trimmed = name.trim()
    if (!trimmed) return
    updateList((list) => ({
      ...list,
      items: list.items.map((item) => (item.id === id ? { ...item, name: trimmed } : item)),
    }))
  }

  function setBudget(budget: number) {
    updateList((list) => ({ ...list, budget }))
  }

  function useAlternativeBrand(id: string) {
    updateList((list) => ({
      ...list,
      items: list.items.map((item) =>
        item.id === id && !item.purchased ? swapProductBrand(item) : item,
      ),
    }))
  }

  function removeList(id: string) {
    setLists((current) => current.filter((list) => list.id !== id))
    setSelectedId((current) => (current === id ? null : current))
  }

  function replaceCategory(current: string, next: string) {
    setLists((existing) =>
      existing.map((list) => ({ ...list, items: replaceItemCategory(list.items, current, next) })),
    )
  }

  function replaceBrand(current: string, next?: string) {
    setLists((existing) =>
      existing.map((list) => ({ ...list, items: replaceItemBrand(list.items, current, next) })),
    )
  }

  return {
    lists,
    selectedList,
    setSelectedId,
    createList,
    createFromTemplate,
    addItem,
    renameItem,
    toggleItem,
    useAlternativeBrand,
    setBudget,
    removeList,
    replaceCategory,
    replaceBrand,
  }
}
