import { apiRequest } from './api-client'

import type { Envelope, MyOrganization, OrganizationReview, Paginated, Question } from '@/types'

export type { MyOrganization }

/** Fields of `Api::Public::OrganizationBlueprint` used by the reviews summary. */
export interface PublicOrganizationSummary {
  id: number
  slug: string
  reviews_count: number
  average_rating: number | null
}

/** Minimal `Api::EventBlueprint` (organizer view) for the «Про події» tab. */
export interface OrganizationEventSummary {
  id: number
  title: string | null
}

type PageParams = { page?: number; pageSize?: number }

export const orgFeedbackService = {
  /** `GET /organizations/my` — comes from the organization cabinet API (developer 4). */
  myOrganizations: (options?: { signal?: AbortSignal }) =>
    options?.signal
      ? apiRequest<Envelope<MyOrganization[]>>('/api/v1/organizations/my', {
          signal: options.signal,
        })
      : apiRequest<Envelope<MyOrganization[]>>('/api/v1/organizations/my'),
  organizationQuestions: (organizationId: number, params: PageParams = {}) =>
    apiRequest<Paginated<Question>>(`/api/v1/organizations/${organizationId}/questions`, {
      params,
    }),
  eventQuestions: (eventId: number, params: PageParams = {}) =>
    apiRequest<Paginated<Question>>(`/api/v1/events/${eventId}/questions`, { params }),
  organizationEvents: (organizationId: number, params: PageParams = {}) =>
    apiRequest<Paginated<OrganizationEventSummary>>(
      `/api/v1/organizations/${organizationId}/events`,
      { params },
    ),
  organizationReviews: (organizationId: number, params: PageParams = {}) =>
    apiRequest<Paginated<OrganizationReview>>(`/api/v1/organizations/${organizationId}/reviews`, {
      params,
    }),
  publicOrganization: (slug: string) =>
    // The public endpoint wraps the record in { organization } rather than { data }.
    apiRequest<{ organization: PublicOrganizationSummary }>(`/api/v1/public/organizations/${slug}`),
}
