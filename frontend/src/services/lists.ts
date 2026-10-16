import type { ShoppingItem, ShoppingList } from '../types/shopping'

import { apiRequest } from './api.ts'

export type ItemInput = Omit<ShoppingItem, 'id'>

const request = <T>(path = '', method = 'GET', body?: unknown) =>
  apiRequest<T>(`lists${path}`, method, body)

export const listsApi = {
  all: () => request<{ lists: ShoppingList[] }>(),
  create: (name: string, items: Omit<ItemInput, 'purchased' | 'purchasedQuantity'>[] = []) =>
    request<{ list: ShoppingList }>('', 'POST', { name, items }),
  update: (id: string, data: Partial<Pick<ShoppingList, 'name' | 'budget'>>) =>
    request<{ list: ShoppingList }>(`/${id}`, 'PATCH', data),
  remove: (id: string) => request<void>(`/${id}`, 'DELETE'),
  addItem: (id: string, item: Omit<ItemInput, 'purchased' | 'purchasedQuantity'>) =>
    request<{ list: ShoppingList }>(`/${id}/items`, 'POST', item),
  updateItem: (
    id: string,
    itemId: string,
    data: Partial<ItemInput> | { brand?: string | null; alternativeBrand?: string | null },
  ) => request<{ list: ShoppingList }>(`/${id}/items/${itemId}`, 'PATCH', data),
  removeItem: (id: string, itemId: string) => request<void>(`/${id}/items/${itemId}`, 'DELETE'),
}
