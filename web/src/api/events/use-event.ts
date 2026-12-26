// web/src/api/events/use-event.ts
import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import { queryKeys } from '@/api/query/keys'
import type { ResponseOf } from '@/api/types'

export function useEvent(id: number) {
  return useQuery({
    queryKey: queryKeys.events.detail(id),
    queryFn: ({ signal }) =>
      apiRequest<ResponseOf<'/api/v1/events/{id}', 'get'>>(`/api/v1/events/${id}`, { signal }),
    enabled: Boolean(id),
  })
}
