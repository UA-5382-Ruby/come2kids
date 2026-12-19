import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { useCheckIn } from '@/api/check-ins/use-check-in'
import { apiRequest } from '@/services'

jest.mock('@/services/api-client', () => ({
  apiRequest: jest.fn(),
}))

const mockedApiRequest = apiRequest as jest.MockedFunction<typeof apiRequest>

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
}

describe('useCheckIn', () => {
  const mockResponse = {
    id: 100,
    status: 'used',
    used_at: '2026-12-19T10:00:00Z',
    holder_name: 'John Doe',
    ticket_type_name: 'VIP',
  }

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('checks in a ticket', async () => {
    mockedApiRequest.mockResolvedValueOnce(mockResponse)

    const { result } = renderHook(() => useCheckIn(5, 10), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.mutateAsync({ qr_token: 'ABC-123' })
    })

    // ← Додати waitFor для очікування оновлення стану
    await waitFor(() => expect(result.current.isSuccess).toBe(true))

    expect(result.current.data).toEqual(mockResponse)
    expect(mockedApiRequest).toHaveBeenCalledWith('/api/v1/organizations/5/events/10/check_ins', {
      method: 'POST',
      data: { qr_token: 'ABC-123' },
    })
  })

  it('handles check-in error', async () => {
    mockedApiRequest.mockRejectedValueOnce(new Error('Ticket not found'))

    const { result } = renderHook(() => useCheckIn(5, 10), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      try {
        await result.current.mutateAsync({ qr_token: 'INVALID' })
      } catch {
        // очікувана помилка
      }
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})
