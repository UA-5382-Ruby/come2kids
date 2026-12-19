import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { useCategories } from '@/api/categories/use-categories'
import { apiRequest } from '@/services'

jest.mock('@/services/api-client', () => ({
  apiRequest: jest.fn(),
}))

const mockedApiRequest = apiRequest as jest.MockedFunction<typeof apiRequest>

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

describe('useCategories', () => {
  const mockCategories = [
    { id: 1, name: 'Театр', slug: 'theater' },
    { id: 2, name: 'Музика', slug: 'music' },
  ]

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('fetches categories', async () => {
    mockedApiRequest.mockResolvedValueOnce(mockCategories)

    const { result } = renderHook(() => useCategories(), {
      wrapper: createWrapper(),
    })

    expect(result.current.isLoading).toBe(true)

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(mockCategories)
    expect(mockedApiRequest).toHaveBeenCalledWith('/api/v1/categories', {
      params: undefined,
    })
  })

  it('passes locale param', async () => {
    mockedApiRequest.mockResolvedValueOnce(mockCategories)

    const { result } = renderHook(() => useCategories({ locale: 'en' }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockedApiRequest).toHaveBeenCalledWith('/api/v1/categories', {
      params: { locale: 'en' },
    })
  })

  it('does not fetch when enabled is false', async () => {
    const { result } = renderHook(() => useCategories({ enabled: false }), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100))
    })

    expect(result.current.isLoading).toBe(false)
    expect(result.current.data).toBeUndefined()
    expect(mockedApiRequest).not.toHaveBeenCalled()
  })

  it('handles error', async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error('Network error'))

    const { result } = renderHook(() => useCategories(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(result.current.error).toBeDefined()
  })
})
