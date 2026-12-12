import type { MonthlyTemplate } from '../types/shopping'

import { apiRequest as request } from './api.ts'

export const planningApi = {
  listCategories: () => request<{ listCategories: string[] }>('list-categories'),
  createListCategory: (name: string) => request<{ listCategories: string[] }>('list-categories', 'POST', { name }),
  changeListCategory: (name: string, next?: string) =>
    request<{ listCategories: string[] }>(`list-categories/${encodeURIComponent(name)}`, next === undefined ? 'DELETE' : 'PATCH', next === undefined ? undefined : { name: next }),
  categories: () => request<{ categories: string[] }>('categories'),
  orderCategories: (names: string[]) => request<{ categories: string[] }>('categories/order', 'PUT', { names }),
  brands: () => request<{ brands: string[] }>('brands'),
  template: () => request<{ template: MonthlyTemplate }>('monthly-template'),
  saveTemplate: (template: MonthlyTemplate) => request<{ template: MonthlyTemplate }>('monthly-template', 'PUT', template),
  create: (kind: 'categories' | 'brands', name: string) => request<Record<string, string[]>>(kind, 'POST', { name }),
  change: (kind: 'categories' | 'brands', name: string, next?: string) =>
    request<Record<string, string[]>>(`${kind}/${encodeURIComponent(name)}`, next === undefined ? 'DELETE' : 'PATCH', next === undefined ? undefined : { name: next }),
}
