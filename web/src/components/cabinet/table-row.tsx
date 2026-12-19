import { useId } from 'react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui'

export interface TableRowProps {
  title: string
  /** Cell contents. Rendered in object key order unless `columnKeys` is given. */
  values: Record<string, ReactNode>
  /**
   * Column keys (same as the header's `columns[].key`) in display order. When given,
   * renders exactly one cell per key: a missing key yields an empty cell, extra keys
   * are ignored. Prevents cells drifting out of line with the header.
   */
  columnKeys?: readonly string[]
  actionLabel: string
  /** When omitted, no action button is rendered (the action cell stays empty). */
  onView?: () => void
}

const TD_CLASSES = 'px-4 py-3 text-sm text-ink-900'

/**
 * Presentational `<tr>`; screens provide the surrounding `<table><tbody>`.
 * The action cell is always rendered, so use it together with a `TableHeader`
 * that has `actionLabel`, otherwise the column counts differ.
 */
export function TableRow({ title, values, columnKeys, actionLabel, onView }: TableRowProps) {
  const titleId = useId()
  const keys = columnKeys ?? Object.keys(values)

  return (
    <tr className="border-b border-ink-200 transition-colors hover:bg-surface-subtle">
      <th id={titleId} scope="row" className={`${TD_CLASSES} text-left font-semibold`}>
        {title}
      </th>
      {keys.map((key) => (
        <td key={key} className={TD_CLASSES}>
          {values[key]}
        </td>
      ))}
      <td className={TD_CLASSES}>
        {onView && (
          <Button variant="ghost" size="sm" aria-describedby={titleId} onClick={onView}>
            {actionLabel}
          </Button>
        )}
      </td>
    </tr>
  )
}
