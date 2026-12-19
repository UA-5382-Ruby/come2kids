import type { ReactNode } from 'react'

import { cn } from '@/utils'

export interface DiffRowProps {
  /** Field name, rendered as the row header. */
  field: string
  /** Value before the revision. */
  before: ReactNode
  /** Value after the revision. */
  after: ReactNode
  /**
   * Overrides change detection. By default values are compared only when both are
   * strings or numbers; any ReactNode pair is treated as changed.
   */
  changed?: boolean
  /** Visually hidden text announced before the "before" value (e.g. "Before"). */
  beforeLabel?: string
  /** Visually hidden text announced before the "after" value (e.g. "After"). */
  afterLabel?: string
}

const CELL_CLASSES = 'px-4 py-3 text-sm text-ink-900'

function isPrimitive(value: ReactNode): value is string | number {
  return typeof value === 'string' || typeof value === 'number'
}

/**
 * Presentational `<tr>` comparing a field before and after a revision;
 * screens provide the surrounding `<table><tbody>`.
 */
export function DiffRow({ field, before, after, changed, beforeLabel, afterLabel }: DiffRowProps) {
  const isChanged = changed ?? !(isPrimitive(before) && isPrimitive(after) && before === after)

  return (
    <tr className="border-b border-ink-200">
      <th scope="row" className={cn(CELL_CLASSES, 'text-left font-semibold')}>
        {field}
      </th>
      <td className={cn(CELL_CLASSES, isChanged && 'bg-danger-subtle')}>
        {beforeLabel && <span className="sr-only">{beforeLabel} </span>}
        {before}
      </td>
      <td className={cn(CELL_CLASSES, isChanged && 'bg-success-subtle')}>
        {afterLabel && <span className="sr-only">{afterLabel} </span>}
        {after}
      </td>
    </tr>
  )
}
