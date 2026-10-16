import { defaultCategory, mergeCategories, normalizeCategory } from './categoryStorage.ts'
import type { ShoppingList } from '../types/shopping'

export function listCategoryName(list: Pick<ShoppingList, 'category'>): string {
  return normalizeCategory(list.category ?? '') || defaultCategory
}

export function getListCategories(lists: ShoppingList[]): string[] {
  return mergeCategories(lists.map(listCategoryName)).sort((a, b) => a.localeCompare(b, 'pt-BR'))
}

export function filterListsByCategory(lists: ShoppingList[], category: string): ShoppingList[] {
  const key = normalizeCategory(category).toLocaleLowerCase('pt-BR')

  return key ? lists.filter((list) => listCategoryName(list).toLocaleLowerCase('pt-BR') === key) : lists
}
