export async function apiRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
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
