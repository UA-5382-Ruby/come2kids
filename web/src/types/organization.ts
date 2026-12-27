import type { OrgRole } from './auth'
import type { OrganizationStatus } from './moderation'

export type OrganizationRole = OrgRole

/** `Api::MyOrganizationBlueprint`: a membership of the current user. */
export interface MyOrganization {
  role: OrganizationRole
  organization: {
    id: number
    slug: string
    status: OrganizationStatus
    name: string
    logo_url: string | null
  }
}

export interface OrganizationTranslation {
  name: string
  description: string | null
}

/** `Api::OrganizationDetailsBlueprint`. */
export interface OrganizationDetails {
  id: number
  slug: string
  status: OrganizationStatus
  contact_email: string
  phone: string | null
  website: string | null
  address: string | null
  city: string | null
  logo_url: string | null
  rejection_reason: string | null
  block_reason: string | null
  approved_at: string | null
  average_rating: number | null
  reviews_count: number
  translations: {
    uk: OrganizationTranslation | null
    en: OrganizationTranslation | null
  }
  role: OrganizationRole
}

export interface OrganizationTranslationInput {
  name: string
  description: string
}

export interface OrganizationTranslationsInput {
  uk: OrganizationTranslationInput
  /** A blank `en` block on update deletes the English translation. */
  en?: OrganizationTranslationInput
}

export interface CreateOrganizationInput {
  translations: OrganizationTranslationsInput
  contact_email: string
}

export interface UpdateOrganizationInput {
  translations?: OrganizationTranslationsInput
  contact_email?: string
  phone?: string
  website?: string
  address?: string
  city?: string
}

export interface CreateOrganizationResponse {
  message: string
  organization: {
    id: number
    slug: string
    status: OrganizationStatus
    contact_email: string
  }
}

export interface UpdateOrganizationResponse {
  message: string
  data: OrganizationDetails
}
