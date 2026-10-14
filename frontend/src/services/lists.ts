import type { ShoppingItem, ShoppingList } from '../types/shopping'

export type ItemInput = Omit<ShoppingItem, 'id'>

async function request<T>(path = '', method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/lists${path}`, {
    method,
    credentials: 'include',
    headers: {
      'X-Requested-With': 'Listahub',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 204) return undefined as T
  const data = await response.json()

  if (!response.ok) throw new Error(data.error?.message ?? 'Não foi possível salvar os dados.')

  return data as T
}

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
