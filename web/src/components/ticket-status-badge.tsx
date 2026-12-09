import type { TicketStatus } from '@/types/api'
import { cn } from '@/utils/cn'

const LABELS: Record<TicketStatus, string> = {
  valid: 'Дійсний',
  used: 'Використаний',
  cancelled: 'Скасований',
}

const STYLES: Record<TicketStatus, string> = {
  valid: 'bg-emerald-100 text-emerald-800',
  used: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-rose-100 text-rose-800',
}

interface TicketStatusBadgeProps {
  status: TicketStatus
  className?: string
}

export function TicketStatusBadge({ status, className }: TicketStatusBadgeProps) {
  return (
    <span className={cn('rounded-full px-3 py-1 text-sm font-medium', STYLES[status], className)}>
      {LABELS[status]}
    </span>
  )
}
