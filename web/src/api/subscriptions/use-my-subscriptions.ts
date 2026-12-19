import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import { queryKeys } from '@/api/query/keys'
import type { ResponseOf } from '@/api/types'

export interface UseMySubscriptionsOptions {
  target_type?: 'event' | 'organization'
  page?: number
  pageSize?: number
  enabled?: boolean
}

export function useMySubscriptions(options: UseMySubscriptionsOptions = {}) {
  const { enabled = true, ...filters } = options

  return useQuery({
    queryKey: queryKeys.subscriptions.list(filters),
    queryFn: () =>
      apiRequest<ResponseOf<'/api/v1/subscriptions/my', 'get'>>('/api/v1/subscriptions/my', {
        params: filters,
      }),
    enabled,
  })
}
