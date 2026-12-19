import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { env } from '@/config'
import { redirectToLogin } from '@/services'
import type { ApiError } from '@/types'
declare module 'axios' {
  export interface AxiosRequestConfig {
    skipAuthRedirect?: boolean
  }
}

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

export const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiBaseUrl,
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  try {
    const token = localStorage.getItem('access_token')
    if (token) config.headers.set('Authorization', `Bearer ${token}`)
    config.headers.set('Accept-Language', localStorage.getItem('locale') ?? 'uk')
    return config
  } catch (error) {
    return Promise.reject(error)
  }
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401 && !error.config?.skipAuthRedirect) {
      redirectToLogin()
    }
    const status = error.response?.status ?? 0
    const data: unknown = error.response?.data
    const payload =
      typeof data === 'object' &&
      data !== null &&
      typeof (data as ApiError).code === 'string' &&
      typeof (data as ApiError).message === 'string'
        ? (data as ApiError)
        : undefined
    throw new ApiRequestError(status, payload ?? { code: 'UNKNOWN', message: error.message })
  },
)

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('come2kids_access_token')
      window.dispatchEvent(new CustomEvent('auth:logout'))
    }
    return Promise.reject(error)
  },
)

export async function apiRequest<T>(path: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.request<T>({ ...config, url: path })
  if (response.status === 204) return undefined as T
  return response.data
}
