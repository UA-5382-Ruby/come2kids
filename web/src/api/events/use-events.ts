import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import { queryKeys } from '@/api/query/keys'
import type { ResponseOf } from '@/api/types'

export interface UseEventsFilters {
  page?: number
  pageSize?: number
  category_id?: number
  city?: string
  organization_id?: number
  location_type?: string
  date_from?: string
  date_to?: string
  q?: string
  locale?: string
  sort?: string
  direction?: string
}

export interface UseEventsOptions extends UseEventsFilters {
  enabled?: boolean
}

export function useEvents(options: UseEventsOptions = {}) {
  const { enabled = true, ...filters } = options

  return useQuery({
    queryKey: queryKeys.events.list(filters),
    queryFn: () =>
      apiRequest<ResponseOf<'/api/v1/events', 'get'>>('/api/v1/events', {
        params: filters,
      }),
    enabled,
  })
}
