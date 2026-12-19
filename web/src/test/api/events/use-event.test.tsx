import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEvent } from '@/api/events/use-event'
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

describe('useEvent', () => {
  const mockEvent = {
    id: 42,
    title: 'Test Event',
    status: 'published',
    start_at: '2026-06-15T10:00:00Z',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('fetches event by id', async () => {
    mockedApiRequest.mockResolvedValueOnce(mockEvent)

    const { result } = renderHook(() => useEvent(42), {
      wrapper: createWrapper(),
    })

    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(mockEvent)
    expect(mockedApiRequest).toHaveBeenCalledWith('/api/v1/events/42')
  })

  it('does not fetch when id is falsy', async () => {
    const { result } = renderHook(() => useEvent(0), {
      wrapper: createWrapper(),
    })

    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(result.current.isLoading).toBe(false)
    expect(mockedApiRequest).not.toHaveBeenCalled()
  })
})
