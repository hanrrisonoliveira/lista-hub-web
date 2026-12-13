import type { ListTemplate, ListType, NewTemplate } from '../types/shopping'

import { apiRequest as request } from './api.ts'

type Catalog = 'categories' | 'brands'

// Categorias de produtos pertencem a um tipo de lista; sem o filtro, a API usa o mercado.
const typeFilter = (kind: Catalog, type: ListType) => kind === 'categories' && type !== 'MARKET' ? `?type=${type}` : ''

export const planningApi = {
  listCategories: () => request<{ listCategories: string[] }>('list-categories'),
  createListCategory: (name: string) => request<{ listCategories: string[] }>('list-categories', 'POST', { name }),
  changeListCategory: (name: string, next?: string) =>
    request<{ listCategories: string[] }>(`list-categories/${encodeURIComponent(name)}`, next === undefined ? 'DELETE' : 'PATCH', next === undefined ? undefined : { name: next }),
  categories: (type: ListType = 'MARKET') => request<{ categories: string[] }>(`categories${typeFilter('categories', type)}`),
  orderCategories: (names: string[], type: ListType = 'MARKET') => request<{ categories: string[] }>(`categories/order${typeFilter('categories', type)}`, 'PUT', { names }),
  brands: () => request<{ brands: string[] }>('brands'),
  templates: () => request<{ templates: ListTemplate[] }>('templates'),
  createTemplate: ({ name, type, items }: NewTemplate) => request<{ template: ListTemplate }>('templates', 'POST', { name, type, items }),
  saveTemplate: ({ id, name, items }: ListTemplate) => request<{ template: ListTemplate }>(`templates/${id}`, 'PUT', { name, items }),
  removeTemplate: (id: string) => request<void>(`templates/${id}`, 'DELETE'),
  create: (kind: Catalog, name: string, type: ListType = 'MARKET') => request<Record<string, string[]>>(`${kind}${typeFilter(kind, type)}`, 'POST', { name }),
  change: (kind: Catalog, name: string, next?: string, type: ListType = 'MARKET') =>
    request<Record<string, string[]>>(`${kind}/${encodeURIComponent(name)}${typeFilter(kind, type)}`, next === undefined ? 'DELETE' : 'PATCH', next === undefined ? undefined : { name: next }),
}
