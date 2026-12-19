export interface TableColumn {
  key: string
  label: string
  /** Fixed column width in px. */
  width: number
}

export interface TableHeaderProps {
  titleLabel: string
  columns: TableColumn[]
  actionLabel?: string
}

const TH_CLASSES = 'px-4 py-3 text-left text-sm font-semibold text-ink-600'

/**
 * Presentational `<thead>`; screens provide the surrounding `<table>`.
 * `actionLabel` and the rows' action cell must be used together, otherwise the column counts differ.
 */
export function TableHeader({ titleLabel, columns, actionLabel }: TableHeaderProps) {
  return (
    <thead className="bg-surface-subtle">
      <tr>
        <th scope="col" className={TH_CLASSES}>
          {titleLabel}
        </th>
        {columns.map((column) => (
          <th key={column.key} scope="col" className={TH_CLASSES} style={{ width: column.width }}>
            {column.label}
          </th>
        ))}
        {actionLabel !== undefined && (
          <th scope="col" className={TH_CLASSES}>
            {actionLabel}
          </th>
        )}
      </tr>
    </thead>
  )
}
