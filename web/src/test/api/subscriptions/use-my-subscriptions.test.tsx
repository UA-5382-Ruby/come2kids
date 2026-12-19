import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useMySubscriptions } from '@/api/subscriptions/use-my-subscriptions'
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

describe('useMySubscriptions', () => {
  const mockResponse = {
    data: [
      {
        id: 1,
        target_type: 'event',
        target_id: 10,
        target_name: 'Event 10',
        created_at: '2026-01-01T00:00:00Z',
      },
    ],
    pagination: { page: 1, pageSize: 20, totalCount: 1, totalPages: 1 },
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('fetches subscriptions', async () => {
    mockedApiRequest.mockResolvedValueOnce(mockResponse)

    const { result } = renderHook(() => useMySubscriptions(), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockedApiRequest).toHaveBeenCalledWith('/api/v1/subscriptions/my', {
      params: {},
    })
  })

  it('passes target_type filter', async () => {
    mockedApiRequest.mockResolvedValueOnce(mockResponse)

    const { result } = renderHook(() => useMySubscriptions({ target_type: 'event' }), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(mockedApiRequest).toHaveBeenCalledWith('/api/v1/subscriptions/my', {
      params: { target_type: 'event' },
    })
  })
})
