// web/src/types/api.ts
// Ручні типи замінено на згенеровані з swagger (src/api/generated/schema.ts)
// Якщо типу немає в swagger — залишаємо ручний.

import type { components } from '@/api/generated/schema'

export type UserProfile = components['schemas']['user_profile']
export type UserSummary = components['schemas']['user_summary']
export type ModerationUser = components['schemas']['moderation_user']
export type ModerationOrganization = components['schemas']['moderation_organization']
export type ModerationEvent = components['schemas']['moderation_event']
export type ModerationEventRevision = components['schemas']['moderation_event_revision']
export type Appeal = components['schemas']['appeal']
export type ModerationLog = components['schemas']['moderation_log']
export type EventMedia = components['schemas']['eventMedia']
export type EventMediaResponse = components['schemas']['eventMediaResponse']
export type EventMediaList = components['schemas']['eventMediaList']
export type EventImageOrder = components['schemas']['eventImageOrder']
export type DraftEventTranslation = components['schemas']['draftEventTranslation']
export type DraftTicketType = components['schemas']['draftTicketType']
export type DraftEvent = components['schemas']['draftEvent']
export type DraftEventRequest = components['schemas']['draftEventRequest']
export type ManagedEvent = components['schemas']['managedEvent']
export type ManagedEventResponse = components['schemas']['managedEventResponse']
export type EventRevision = components['schemas']['eventRevision']
export type EventRevisionResponse = components['schemas']['eventRevisionResponse']
export type ParticipantTicket = components['schemas']['participantTicket']
export type ParticipantPage = components['schemas']['participantPage']
export type Pagination = components['schemas']['pagination']
export type ApiError = components['schemas']['error']

export type TicketStatus = 'valid' | 'used' | 'cancelled'

export type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'expired'

export type EventStatus =
  'draft' | 'under_review' | 'published' | 'rejected' | 'cancelled' | 'cancelled_by_organizer'

export type OrganizationStatus = 'pending_approval' | 'approved' | 'rejected' | 'blocked'

export type SubscriptionTargetType = 'event' | 'organization'

export type PaginatedResponse<T> = {
  data: T[]
  pagination: Pagination
}

export type DataResponse<T> = {
  data: T
}
