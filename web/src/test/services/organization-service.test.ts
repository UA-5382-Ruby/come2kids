import { ApiRequestError, apiRequest } from '@/services/api-client'
import { isAlreadyOwnerError, organizationService } from '@/services/organization-service'

// A stand-in for the module keeps the real client (and its `@/services` import cycle) out of play.
jest.mock('@/services/api-client', () => ({
  apiRequest: jest.fn().mockResolvedValue({}),
  ApiRequestError: class ApiRequestError extends Error {
    status: number
    code: string
    details?: unknown
    constructor(status: number, payload: { code: string; message: string; details?: unknown }) {
      super(payload.message)
      this.status = status
      this.code = payload.code
      this.details = payload.details
    }
  },
}))

const request = apiRequest as jest.MockedFunction<typeof apiRequest>

describe('organizationService', () => {
  it('lists the memberships of the user', async () => {
    await organizationService.listMine()
    expect(request).toHaveBeenCalledWith('/api/v1/organizations/my', {})
  })

  it('forwards the abort signal', async () => {
    const { signal } = new AbortController()
    await organizationService.listMine({ signal })
    await organizationService.get(4, { signal })
    expect(request).toHaveBeenNthCalledWith(1, '/api/v1/organizations/my', { signal })
    expect(request).toHaveBeenNthCalledWith(2, '/api/v1/organizations/4', { signal })
  })

  it('wraps the organization of create and update in `organization`', async () => {
    const input = {
      contact_email: 'club@example.com',
      translations: { uk: { name: 'Клуб', description: 'Опис' } },
    }
    await organizationService.create(input)
    await organizationService.update(7, { phone: '+380501112233', city: 'Київ' })
    expect(request).toHaveBeenNthCalledWith(1, '/api/v1/organizations', {
      method: 'POST',
      data: { organization: input },
    })
    expect(request).toHaveBeenNthCalledWith(2, '/api/v1/organizations/7', {
      method: 'PUT',
      data: { organization: { phone: '+380501112233', city: 'Київ' } },
    })
  })

  it('uploads the logo as multipart in the `logo` field without a Content-Type', async () => {
    const file = new File(['png'], 'logo.png', { type: 'image/png' })
    await organizationService.uploadLogo(3, file)

    const [path, config] = request.mock.calls[0]
    expect(path).toBe('/api/v1/organizations/3/logo')
    expect(config?.method).toBe('PUT')
    expect(config?.headers).toBeUndefined()
    expect(config?.data).toBeInstanceOf(FormData)
    expect((config?.data as FormData).get('logo')).toBe(file)
  })

  it('deletes the logo', async () => {
    await organizationService.deleteLogo(3)
    expect(request).toHaveBeenCalledWith('/api/v1/organizations/3/logo', { method: 'DELETE' })
  })

  it('returns what the API answered', async () => {
    request.mockResolvedValueOnce({ data: [] })
    await expect(organizationService.listMine()).resolves.toEqual({ data: [] })
  })

  it('passes API errors through', async () => {
    const error = new ApiRequestError(422, {
      code: 'VALIDATION_ERROR',
      message: 'Invalid',
      details: [{ field: 'contact_email', message: 'is invalid' }],
    })
    request.mockRejectedValueOnce(error)
    await expect(organizationService.update(1, { contact_email: 'x' })).rejects.toBe(error)
  })
})

describe('isAlreadyOwnerError', () => {
  it('recognises ALREADY_OWNER and the 403 of the policy', () => {
    expect(
      isAlreadyOwnerError(new ApiRequestError(422, { code: 'ALREADY_OWNER', message: '' })),
    ).toBe(true)
    expect(isAlreadyOwnerError(new ApiRequestError(403, { code: 'FORBIDDEN', message: '' }))).toBe(
      true,
    )
  })

  it('ignores other errors', () => {
    expect(
      isAlreadyOwnerError(new ApiRequestError(422, { code: 'VALIDATION_ERROR', message: '' })),
    ).toBe(false)
    expect(isAlreadyOwnerError(new Error('boom'))).toBe(false)
  })
})
