export interface Pagination {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
}

export interface ApiErrorDetail {
  field?: string
  message: string
}

export interface ApiError {
  code: string
  message: string
  details?: ApiErrorDetail[]
}

export type TicketStatus = 'valid' | 'used' | 'cancelled'
