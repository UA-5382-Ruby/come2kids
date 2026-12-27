import { ApiRequestError, apiRequest } from './api-client'

import type {
  CreateOrganizationInput,
  CreateOrganizationResponse,
  Envelope,
  MyOrganization,
  OrganizationDetails,
  UpdateOrganizationInput,
  UpdateOrganizationResponse,
} from '@/types'

interface RequestOptions {
  signal?: AbortSignal
}

/** Spreads `signal` only when present, so calls without it keep a minimal request config. */
const withSignal = (options?: RequestOptions) => (options?.signal ? { signal: options.signal } : {})

/** Organization cabinet API (`/organizations/my`, `/organizations/:id`, `/organizations/:id/logo`). */
export const organizationService = {
  /** `GET /organizations/my`: memberships (owner or manager) of the current user. */
  listMine: (options?: RequestOptions) =>
    apiRequest<Envelope<MyOrganization[]>>('/api/v1/organizations/my', withSignal(options)),

  /** `GET /organizations/:id`: details with `translations`, `role` and moderation reasons. */
  get: (id: number, options?: RequestOptions) =>
    apiRequest<Envelope<OrganizationDetails>>(`/api/v1/organizations/${id}`, withSignal(options)),

  /** `POST /organizations`: the organization goes to moderation; 422 `ALREADY_OWNER` for an owner. */
  create: (organization: CreateOrganizationInput) =>
    apiRequest<CreateOrganizationResponse>('/api/v1/organizations', {
      method: 'POST',
      data: { organization },
    }),

  /** `PUT /organizations/:id`: sends only the given fields; returns the updated details. */
  update: (id: number, organization: UpdateOrganizationInput) =>
    apiRequest<UpdateOrganizationResponse>(`/api/v1/organizations/${id}`, {
      method: 'PUT',
      data: { organization },
    }),

  /** `PUT /organizations/:id/logo`: multipart, the file goes in the `logo` field. */
  uploadLogo: (id: number, file: File) => {
    const formData = new FormData()
    formData.append('logo', file)
    // No Content-Type: the HTTP client adds the multipart boundary itself.
    return apiRequest<Envelope<OrganizationDetails>>(`/api/v1/organizations/${id}/logo`, {
      method: 'PUT',
      data: formData,
    })
  },

  /** `DELETE /organizations/:id/logo`. */
  deleteLogo: (id: number) =>
    apiRequest<Envelope<OrganizationDetails>>(`/api/v1/organizations/${id}/logo`, {
      method: 'DELETE',
    }),
}

/**
 * A user who already owns an organization cannot create another one: the service answers 422
 * `ALREADY_OWNER`, and the policy answers 403 before the service runs.
 */
export function isAlreadyOwnerError(error: unknown): boolean {
  return (
    error instanceof ApiRequestError && (error.code === 'ALREADY_OWNER' || error.status === 403)
  )
}
