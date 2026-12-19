import type { ReactNode } from 'react'
import { TicketStatusBadge } from '@/components/ticket-status-badge'
import type { TicketStatus } from '@/types'
import { cn } from '@/utils'

export interface TicketCardProps {
  status: TicketStatus
  code: string
  ticketType: string
  dates: string
  place: string
  qrSlot: ReactNode
  className?: string
}

export function TicketCard({
  status,
  code,
  ticketType,
  dates,
  place,
  qrSlot,
  className,
}: TicketCardProps) {
  return (
    <article
      className={cn(
        'flex items-start justify-between gap-6 rounded-lg border-2 border-ink-200 bg-surface-raised p-6',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex items-center gap-3">
          <h3 className="font-heading text-lg font-bold leading-tight text-ink-900">
            {ticketType}
          </h3>
          <TicketStatusBadge status={status} />
        </div>
        <p className="text-sm font-semibold text-ink-600">{code}</p>
        <p className="text-base text-ink-900">{dates}</p>
        <p className="text-sm text-ink-600">{place}</p>
      </div>
      <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center rounded-md border-2 border-dashed border-ink-200">
        {qrSlot}
      </div>
    </article>
  )
}
