import type { MyOrganization, OrganizationDetails } from '@/types'

export function membership(
  id: number,
  role: MyOrganization['role'] = 'owner',
  name = 'Сонечко',
): MyOrganization {
  return {
    role,
    organization: { id, slug: `org-${id}`, status: 'approved', name, logo_url: null },
  }
}

export const organizationDetails: OrganizationDetails = {
  id: 7,
  slug: 'sonechko',
  status: 'approved',
  contact_email: 'info@sonechko.test',
  phone: null,
  website: null,
  address: null,
  city: 'Lviv',
  logo_url: null,
  rejection_reason: null,
  block_reason: null,
  approved_at: '2026-01-01T00:00:00Z',
  average_rating: null,
  reviews_count: 0,
  translations: { uk: { name: 'Сонечко', description: 'Опис' }, en: null },
  role: 'owner',
}
