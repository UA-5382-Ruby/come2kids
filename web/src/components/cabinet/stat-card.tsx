import { useId } from 'react'

export interface StatCardProps {
  label: string
  value: string
  /** Percentage 0..100 (clamped). When omitted, no progress bar is rendered. */
  progress?: number
}

function clampPercent(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0
}

/** Single statistic with an optional progress bar. */
export function StatCard({ label, value, progress }: StatCardProps) {
  const labelId = useId()
  const percent = progress === undefined ? undefined : clampPercent(progress)

  return (
    <div className="flex flex-col gap-2 rounded-md border-2 border-ink-200 bg-surface-raised px-5 py-4">
      <span id={labelId} className="text-sm font-medium text-ink-600">
        {label}
      </span>
      <span className="text-2xl font-semibold text-ink-900">{value}</span>
      {percent !== undefined && (
        <div
          role="progressbar"
          aria-labelledby={labelId}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 w-full overflow-hidden rounded-full bg-surface-muted"
        >
          <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
        </div>
      )}
    </div>
  )
}
