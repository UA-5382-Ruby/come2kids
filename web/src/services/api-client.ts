import { env } from '@/config/env'
import type { ApiError } from '@/types/api'

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string
  readonly details: ApiError['details']

  constructor(status: number, payload: ApiError) {
    super(payload.message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = payload.code
    this.details = payload.details
  }
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...init?.headers },
  })

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as ApiError | null

    throw new ApiRequestError(
      response.status,
      payload ?? { code: 'UNKNOWN', message: response.statusText },
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}
