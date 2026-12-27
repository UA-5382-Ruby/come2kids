import { Building } from 'lucide-react'
import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import { Alert, Button, EmptyState, Skeleton } from '@/components'
import { useActiveOrganization } from '@/context/active-organization-context'

/**
 * Renders the nested route once the active organization is known; until then (or when there
 * is none) shows a placeholder, so pages can rely on `useCurrentOrganization()`.
 */
export function RequireOrganization() {
  const { t } = useTranslation('moderation')
  const { active, isLoading, isError, refetch } = useActiveOrganization()

  if (isLoading) {
    return <Skeleton className="h-40 w-full rounded-lg" />
  }

  if (isError) {
    return (
      <Alert tone="danger" title={t('common.loadFailed')}>
        <Button variant="ghost" size="m" className="-ml-4" onClick={refetch}>
          {t('common.retry')}
        </Button>
      </Alert>
    )
  }

  if (!active) {
    return (
      <div className="flex justify-center rounded-lg border-2 border-border-subtle px-6 py-12">
        <EmptyState
          icon={<Building />}
          title={t('org.noOrganizationTitle')}
          description={t('org.noOrganizationText')}
        />
      </div>
    )
  }

  return <Outlet />
}
