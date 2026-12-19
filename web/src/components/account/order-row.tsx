import { cn } from '@/utils'

export interface OrderRowProps {
  status: string
  sum: string
  count: number
  title: string
  className?: string
}

export function OrderRow({ status, sum, count, title, className }: OrderRowProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 border-b border-ink-200 px-4 py-4 transition-colors hover:bg-surface-subtle',
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="truncate text-base font-semibold text-ink-900">{title}</span>
        <span className="shrink-0 rounded-full bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand">
          {status}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-4">
        <span className="text-sm text-ink-600">{count}</span>
        <span className="text-base font-bold text-ink-900">{sum}</span>
      </div>
    </div>
  )
}
