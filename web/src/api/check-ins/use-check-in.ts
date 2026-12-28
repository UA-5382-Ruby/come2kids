import { useMutation } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import type { ResponseOf, RequestBodyOf } from '@/api/types'

export function useCheckIn(organizationId: number, eventId: number) {
  return useMutation({
    mutationFn: (
      data: RequestBodyOf<
        '/api/v1/organizations/{organization_id}/events/{event_id}/check_ins',
        'post'
      >,
    ) =>
      apiRequest<
        ResponseOf<'/api/v1/organizations/{organization_id}/events/{event_id}/check_ins', 'post'>
      >(`/api/v1/organizations/${organizationId}/events/${eventId}/check_ins`, {
        method: 'POST',
        data,
      }),
  })
}
