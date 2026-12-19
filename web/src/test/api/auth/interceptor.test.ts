import { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { apiClient } from '@/services/api-client'

const mockRedirectToLogin = jest.fn(() => {
  localStorage.removeItem('access_token')
})

jest.mock('@/services/auth-redirect', () => ({
  redirectToLogin: () => mockRedirectToLogin(),
}))

interface MockErrorResponse {
  code: string
  message: string
}

function createMockAxiosError(
  status: number,
  data: MockErrorResponse,
): AxiosError<MockErrorResponse> {
  const response: AxiosResponse<MockErrorResponse> = {
    status,
    data,
    headers: {},
    config: {} as InternalAxiosRequestConfig,
    statusText: '',
  }

  const error = Object.assign(new Error('Mock error'), {
    isAxiosError: true,
    response,
    config: {} as InternalAxiosRequestConfig,
    request: {},
  }) as AxiosError<MockErrorResponse>

  return error
}

describe('apiClient 401 interceptor', () => {
  let adapter: jest.Mock<Promise<AxiosResponse<unknown>>, [InternalAxiosRequestConfig]>

  beforeEach(() => {
    jest.clearAllMocks()
    localStorage.clear()
    adapter = jest.fn<Promise<AxiosResponse<unknown>>, [InternalAxiosRequestConfig]>()
    apiClient.defaults.adapter = adapter
  })

  it('calls redirectToLogin on 401 and clears access_token', async () => {
    localStorage.setItem('access_token', 'test-token')

    const error = createMockAxiosError(401, {
      code: 'UNAUTHORIZED',
      message: 'Token expired',
    })
    adapter.mockRejectedValueOnce(error)

    await expect(apiClient.get('/api/v1/users/me')).rejects.toThrow()

    expect(mockRedirectToLogin).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('access_token')).toBeNull()
  })

  it('does not call redirectToLogin on non-401 errors', async () => {
    localStorage.setItem('access_token', 'test-token')

    const error = createMockAxiosError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Invalid',
    })
    adapter.mockRejectedValueOnce(error)

    await expect(apiClient.post('/api/v1/events', {})).rejects.toThrow()

    expect(mockRedirectToLogin).not.toHaveBeenCalled()
    expect(localStorage.getItem('access_token')).toBe('test-token')
  })

  it('does not interfere with successful responses', async () => {
    const mockResponse: AxiosResponse<{ id: number; email: string }> = {
      status: 200,
      data: { id: 1, email: 'test@test.com' },
      headers: {},
      config: {
        url: '/api/v1/users/me',
        method: 'get',
        headers: {},
      } as InternalAxiosRequestConfig,
      statusText: 'OK',
    }
    adapter.mockResolvedValueOnce(mockResponse)

    const response = await apiClient.get('/api/v1/users/me')

    expect(response.status).toBe(200)
    expect(mockRedirectToLogin).not.toHaveBeenCalled()
  })
})
