import type { ListType, ShoppingItem, ShoppingList } from '../types/shopping'

import { apiRequest } from './api.ts'
import type { ListAction } from './listLifecycle'

export type ItemInput = Omit<ShoppingItem, 'id'>

const request = <T>(path = '', method = 'GET', body?: unknown) =>
  apiRequest<T>(`lists${path}`, method, body)

export const listsApi = {
  transition: (id: string, action: ListAction) =>
    request<{ list: ShoppingList }>(`/${id}/${action}`, 'POST'),
  all: () => request<{ lists: ShoppingList[] }>(),
  get: (id: string) => request<{ list: ShoppingList }>(`/${id}`),
  create: (name: string, items: Omit<ItemInput, 'purchased' | 'purchasedQuantity'>[] = [], category?: string, type?: ListType) =>
    request<{ list: ShoppingList }>('', 'POST', { name, items, ...(type ? { type } : {}), ...(category?.trim() ? { category } : {}) }),
  update: (id: string, data: Partial<Pick<ShoppingList, 'name' | 'category' | 'budget'>>) =>
    request<{ list: ShoppingList }>(`/${id}`, 'PATCH', data),
  remove: (id: string) => request<void>(`/${id}`, 'DELETE'),
  addItem: (id: string, item: Omit<ItemInput, 'purchased' | 'purchasedQuantity'>) =>
    request<{ list: ShoppingList }>(`/${id}/items`, 'POST', item),
  updateItem: (
    id: string,
    itemId: string,
    data: Partial<ItemInput> | Partial<Omit<ShoppingItem, 'brand' | 'alternativeBrand' | 'note'>> & { brand?: string | null; alternativeBrand?: string | null; note?: string | null },
  ) => request<{ list: ShoppingList }>(`/${id}/items/${itemId}`, 'PATCH', data),
  removeItem: (id: string, itemId: string) => request<void>(`/${id}/items/${itemId}`, 'DELETE'),
}
