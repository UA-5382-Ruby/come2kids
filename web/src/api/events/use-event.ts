import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import { queryKeys } from '@/api/query/keys'

export interface EventDetail {
  id: number
  title?: string | null
  description?: string | null
  start_at?: string | null
  end_at?: string | null
  location_type?: string | null
  address?: string | null
  city?: string | null
  online_url?: string | null
  status?: string
  category?: { id: number; name: string } | null
  organization?: { id: number; name: string; slug: string } | null
  banner_url?: string | null
  average_rating?: number | null
  reviews_count?: number
}

export function useEvent(id: number) {
  return useQuery({
    queryKey: queryKeys.events.detail(id),
    queryFn: () => apiRequest<EventDetail>(`/api/v1/events/${id}`),
    enabled: Boolean(id),
  })
}
