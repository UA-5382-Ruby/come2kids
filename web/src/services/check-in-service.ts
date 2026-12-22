import { apiRequest } from './api-client'

import type { Envelope, MyOrganization } from '@/types'

export interface CheckInTicket {
  id: number
  code: string
  status: string
  used_at: string | null
  holder_name: string
  ticket_type_name: string | null
}

export interface CheckInTicketTypeStatistics {
  ticket_type_id: number
  name: string
  issued: number
  checked_in: number
}

export interface CheckInStatistics {
  issued: number
  checked_in: number
  remaining: number
  cancelled: number
  attendance_rate: number
  by_ticket_type: CheckInTicketTypeStatistics[]
}

export const checkInService = {
  myOrganizations: () => apiRequest<Envelope<MyOrganization[]>>('/api/v1/organizations/my'),
  checkIn: (organizationId: number, eventId: number, qrToken: string) =>
    apiRequest<Envelope<CheckInTicket>>(
      `/api/v1/organizations/${organizationId}/events/${eventId}/check_ins`,
      { method: 'POST', data: { qr_token: qrToken } },
    ),
  statistics: (organizationId: number, eventId: number, signal?: AbortSignal) =>
    apiRequest<Envelope<CheckInStatistics>>(
      `/api/v1/organizations/${organizationId}/events/${eventId}/check_in_statistics`,
      signal ? { signal } : {},
    ),
  ticketPdf: (ticketId: number) =>
    apiRequest<Blob>(`/api/v1/tickets/${ticketId}/pdf`, { responseType: 'blob' }),
}
