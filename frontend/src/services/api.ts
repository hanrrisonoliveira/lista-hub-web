export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(message: string, status: number, code = 'UNKNOWN') {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function apiRequest<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method,
    credentials: 'include',
    signal: AbortSignal.timeout(15000),
    headers: {
      'X-Requested-With': 'Listahub',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(
      typeof data?.error?.message === 'string' ? data.error.message : 'Não foi possível concluir a solicitação. Tente novamente.',
      response.status,
      typeof data?.error?.code === 'string' ? data.error.code : 'UNKNOWN',
    )
  }

  if (data === null) throw new ApiError('Resposta inválida do servidor. Tente novamente.', response.status, 'INVALID_RESPONSE')

  return data as T
}
