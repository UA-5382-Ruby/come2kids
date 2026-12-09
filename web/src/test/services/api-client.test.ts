import { apiRequest, ApiRequestError } from '@/services/api-client'

describe('apiRequest', () => {
  const fetchMock = jest.fn()

  beforeEach(() => {
    fetchMock.mockReset()
    globalThis.fetch = fetchMock as unknown as typeof fetch
  })

  it('returns parsed JSON on success', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 7 }) })

    await expect(apiRequest<{ id: number }>('/api/v1/tickets/7')).resolves.toEqual({ id: 7 })
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/tickets/7', expect.any(Object))
  })

  it('returns undefined for a 204 response', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204 })

    await expect(apiRequest('/api/v1/tickets/7')).resolves.toBeUndefined()
  })

  it('throws ApiRequestError with the backend code', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      json: async () => ({ code: 'NOT_FOUND', message: 'Ticket not found.' }),
    })

    await expect(apiRequest('/api/v1/tickets/0')).rejects.toBeInstanceOf(ApiRequestError)
  })
})
