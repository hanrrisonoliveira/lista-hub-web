import type { MonthlyTemplate } from '../types/shopping'

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method, credentials: 'include',
    headers: { 'X-Requested-With': 'Listahub', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const data = await response.json()

  if (!response.ok) throw new Error(data.error?.message ?? 'Não foi possível salvar os dados.')

  return data as T
}

export const planningApi = {
  categories: () => request<{ categories: string[] }>('categories'),
  brands: () => request<{ brands: string[] }>('brands'),
  template: () => request<{ template: MonthlyTemplate }>('monthly-template'),
  saveTemplate: (template: MonthlyTemplate) => request<{ template: MonthlyTemplate }>('monthly-template', 'PUT', template),
  create: (kind: 'categories' | 'brands', name: string) => request<Record<string, string[]>>(kind, 'POST', { name }),
  change: (kind: 'categories' | 'brands', name: string, next?: string) =>
    request<Record<string, string[]>>(`${kind}/${encodeURIComponent(name)}`, next === undefined ? 'DELETE' : 'PATCH', next === undefined ? undefined : { name: next }),
}
