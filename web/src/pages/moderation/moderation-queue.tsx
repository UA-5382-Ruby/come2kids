import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { Alert, Button, EmptyState, Icon, Pagination, Skeleton } from '@/components'
import type { AsyncData } from '@/hooks/use-async-data'
import type { Paginated } from '@/types'

import { errorMessageOf } from './moderation-utils'

export interface QueueBodyProps<T> {
  query: AsyncData<Paginated<T>>
  emptyTitle?: string
  emptyText: string
  page: number
  onPageChange: (page: number) => void
  children: (rows: T[]) => ReactNode
}

/** Loading, error, empty (Figma «Порожня черга») and filled states of a moderation list. */
export function QueueBody<T>({
  query,
  emptyTitle,
  emptyText,
  page,
  onPageChange,
  children,
}: QueueBodyProps<T>) {
  const { t } = useTranslation('moderation')
  const tc = useTranslation('common').t

  // A decision can empty the last page; go back to the last page that still exists.
  const lastPage = Math.max(1, query.data?.pagination.totalPages ?? page)
  const isPastEnd = !query.isLoading && !query.error && page > lastPage
  useEffect(() => {
    if (isPastEnd) onPageChange(lastPage)
  }, [isPastEnd, lastPage, onPageChange])

  if (isPastEnd || (query.isLoading && !query.data?.data.length)) {
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <Skeleton className="h-11 w-full rounded-md" />
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-16 w-full rounded-md" />
        ))}
      </div>
    )
  }

  if (query.error) {
    return (
      <Alert tone="danger" title={t('common.loadFailed')}>
        <p>{errorMessageOf(query.error, t('common.loadFailed'))}</p>
        <Button variant="ghost" size="m" className="-ml-4" onClick={query.reload}>
          {t('common.retry')}
        </Button>
      </Alert>
    )
  }

  const rows = query.data?.data ?? []
  if (rows.length === 0) {
    return (
      <div className="flex justify-center rounded-lg border-2 border-border-subtle px-6 py-12">
        <EmptyState
          icon={<Inbox />}
          title={emptyTitle ?? t('common.emptyTitle')}
          description={emptyText}
        />
      </div>
    )
  }

  const totalPages = query.data?.pagination.totalPages ?? 1
  return (
    <>
      {children(rows)}
      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={onPageChange}
        previousLabel={tc('pagination.previous')}
        nextLabel={tc('pagination.next')}
      />
    </>
  )
}

/** «Переглянути» — Figma Button Secondary M (outline, 40px). */
export function ViewButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <Button variant="secondary" size="m" onClick={onClick}>
      {label}
    </Button>
  )
}

/** Figma Button Ghost M with a leading icon (drawer «Extra actions», e.g. «Заблокувати власника»). */
export function ExtraAction({
  icon,
  label,
  onClick,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
}) {
  return (
    <Button variant="ghost" size="m" leadingIcon={<Icon icon={icon} />} onClick={onClick}>
      {label}
    </Button>
  )
}
