import type { ReactNode } from 'react'

import { AlertCircleIcon, AlertTriangleIcon, CheckCircleIcon, InfoIcon } from '@/components/ui'
import { cn } from '@/utils'

export type CheckInResultState = 'success' | 'used' | 'not_found' | 'cancelled'

export interface CheckInResultProps {
  /** Outcome of the ticket check; drives colour and icon. */
  state: CheckInResultState
  title: string
  description?: string
}

// TODO(track-1.3): Icon — replace the raw icons.tsx imports with the shared Icon component.
const STATE_STYLES: Record<CheckInResultState, { container: string; icon: ReactNode }> = {
  success: {
    container: 'border-success bg-success-subtle text-success',
    icon: <CheckCircleIcon />,
  },
  used: { container: 'border-brand bg-brand-subtle text-brand', icon: <InfoIcon /> },
  not_found: { container: 'border-danger bg-danger-subtle text-danger', icon: <AlertCircleIcon /> },
  cancelled: {
    container: 'border-ink-400 bg-surface-muted text-ink-600',
    icon: <AlertTriangleIcon />,
  },
}

/** Announces the result of a ticket check-in (live region). */
export function CheckInResult({ state, title, description }: CheckInResultProps) {
  const styles = STATE_STYLES[state]

  return (
    // TODO(track-1.4): Badge — replace this state indicator with the shared Badge component.
    <div
      role="status"
      data-state={state}
      className={cn('flex items-start gap-3 rounded-md border-2 px-5 py-4', styles.container)}
    >
      <span aria-hidden="true" className="mt-0.5 inline-flex shrink-0 items-center">
        {styles.icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="text-base font-semibold leading-snug text-ink-900">{title}</p>
        {description && <p className="text-sm leading-normal text-ink-600">{description}</p>}
      </div>
    </div>
  )
}
