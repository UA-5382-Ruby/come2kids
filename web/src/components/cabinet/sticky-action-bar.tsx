import type { ReactNode } from 'react'

import { cn } from '@/utils'

export type StickyActionBarMode = 'draft' | 'published' | 'review'

export interface StickyActionBarProps {
  mode: StickyActionBarMode
  /** Accessible name of the bar's region landmark. */
  ariaLabel: string
  /** The action buttons. */
  children: ReactNode
}

const MODE_CLASSES: Record<StickyActionBarMode, string> = {
  draft: 'border-ink-200 bg-surface-raised',
  published: 'border-success bg-success-subtle',
  review: 'border-accent bg-accent-subtle',
}

/** Bottom-sticky bar for the screen's primary actions; the variant follows `mode`. */
export function StickyActionBar({ mode, ariaLabel, children }: StickyActionBarProps) {
  return (
    <div
      role="region"
      aria-label={ariaLabel}
      data-mode={mode}
      className={cn(
        'sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t-2 px-5 py-3',
        MODE_CLASSES[mode],
      )}
    >
      {children}
    </div>
  )
}
