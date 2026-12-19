import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import type { Pagination } from '@/types'
import { cn } from '@/utils'

export interface PaginationProps {
  pagination: Pagination
  onPageChange: (page: number) => void
  ariaLabel: string
  firstLabel: string
  previousLabel: string
  nextLabel: string
  lastLabel: string
  pageLabel: string
}

type PageEntry = number | 'ellipsis-left' | 'ellipsis-right'

function buildEntries(page: number, pageCount: number): PageEntry[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1)
  }

  const entries: PageEntry[] = [1]
  const left = Math.max(2, page - 1)
  const right = Math.min(pageCount - 1, page + 1)
  if (left > 2) entries.push('ellipsis-left')
  for (let current = left; current <= right; current += 1) entries.push(current)
  if (right < pageCount - 1) entries.push('ellipsis-right')
  entries.push(pageCount)
  return entries
}

function getButtonClass(disabled: boolean, active = false): string {
  return cn(
    'inline-flex h-9 w-9 items-center justify-center rounded-md text-sm font-semibold transition-colors focus-visible:shadow-focus-ring',
    disabled && 'cursor-not-allowed text-ink-400',
    !disabled && !active && 'cursor-pointer text-ink-900 hover:bg-brand-subtle hover:text-brand',
    active && 'cursor-pointer bg-brand text-on-brand hover:bg-brand-hover',
  )
}

export function Pagination({
  pagination,
  onPageChange,
  ariaLabel,
  firstLabel,
  previousLabel,
  nextLabel,
  lastLabel,
  pageLabel,
}: PaginationProps) {
  const { page, totalPages } = pagination
  const entries = buildEntries(page, totalPages)
  const atStart = page <= 1
  const atEnd = page >= totalPages

  return (
    <nav aria-label={ariaLabel} className="flex items-center gap-2">
      <button
        type="button"
        aria-label={firstLabel}
        disabled={atStart}
        onClick={() => onPageChange(1)}
        className={getButtonClass(atStart)}
      >
        <ChevronsLeft size={24} strokeWidth={2} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={previousLabel}
        disabled={atStart}
        onClick={() => onPageChange(page - 1)}
        className={getButtonClass(atStart)}
      >
        <ChevronLeft size={24} strokeWidth={2} aria-hidden="true" />
      </button>
      {entries.map((entry) =>
        typeof entry === 'number' ? (
          <button
            key={entry}
            type="button"
            aria-label={`${pageLabel} ${entry}`}
            aria-current={entry === page ? 'page' : undefined}
            onClick={() => onPageChange(entry)}
            className={getButtonClass(false, entry === page)}
          >
            {entry}
          </button>
        ) : (
          <span
            key={entry}
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center text-sm text-ink-400"
          >
            …
          </span>
        ),
      )}
      <button
        type="button"
        aria-label={nextLabel}
        disabled={atEnd}
        onClick={() => onPageChange(page + 1)}
        className={getButtonClass(atEnd)}
      >
        <ChevronRight size={24} strokeWidth={2} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={lastLabel}
        disabled={atEnd}
        onClick={() => onPageChange(totalPages)}
        className={getButtonClass(atEnd)}
      >
        <ChevronsRight size={24} strokeWidth={2} aria-hidden="true" />
      </button>
    </nav>
  )
}
