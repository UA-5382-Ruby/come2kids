import { Building2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

import { Select } from '@/components/form'
import { ApprovedOverview, StatusNotice } from '@/components/org'
import { Alert, Badge, Button, EmptyState, Link, Skeleton, type BadgeTone } from '@/components/ui'
import { useActiveOrganization } from '@/context/active-organization-context'
import { useAsyncData } from '@/hooks/use-async-data'
import { normalizeLocale } from '@/i18n'
import { organizationService } from '@/services/organization-service'
import type { MyOrganization, OrganizationStatus } from '@/types'

// Same tones as `StatusBadge`, whose built-in labels are not translated yet.
const STATUS_TONES: Record<OrganizationStatus, BadgeTone> = {
  pending_approval: 'accent',
  approved: 'success',
  rejected: 'danger',
  blocked: 'danger',
}

export function OrgDashboardPage() {
  const { t } = useTranslation('org')
  const { memberships, active, isLoading, isError, refetch, setActive } = useActiveOrganization()

  const renderContent = () => {
    if (isLoading) return <DashboardSkeleton />
    if (isError) return <LoadError onRetry={refetch} />
    if (!active) {
      return (
        <EmptyState
          className="self-center"
          icon={<Building2 />}
          title={t('dashboard.emptyTitle')}
          description={t('dashboard.emptyDescription')}
          action={
            <Link as={RouterLink} to="/org/new" arrow>
              {t('dashboard.emptyAction')}
            </Link>
          }
        />
      )
    }

    return (
      <>
        {memberships.length > 1 && (
          <Select
            label={t('dashboard.switcherLabel')}
            containerClassName="max-w-sm"
            value={String(active.organization.id)}
            options={memberships.map(({ organization }) => ({
              value: String(organization.id),
              label: organization.name,
            }))}
            onChange={(event) => setActive(Number(event.target.value))}
          />
        )}
        {/* Keyed so switching organizations never shows the previous one's details. */}
        <OrganizationOverview key={active.organization.id} membership={active} />
      </>
    )
  }

  return (
    <section className="mx-auto flex max-w-5xl flex-col gap-6 p-8">
      <h1 className="typo-h2 text-text-primary">{t('dashboard.title')}</h1>
      {renderContent()}
    </section>
  )
}

function OrganizationOverview({ membership }: { membership: MyOrganization }) {
  const { t, i18n } = useTranslation(['org', 'status'])
  const { id } = membership.organization
  const { data, error, isLoading, reload } = useAsyncData(() => organizationService.get(id), [id])
  const details = data?.data

  if (!details) {
    return error && !isLoading ? <LoadError onRetry={reload} /> : <DashboardSkeleton />
  }

  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language)
  const name =
    details.translations[locale]?.name ??
    details.translations.uk?.name ??
    membership.organization.name
  const { role } = membership

  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <h2 className="typo-h3 text-text-primary">{name}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={STATUS_TONES[details.status]}>
            {t(`status:organization.${details.status}`)}
          </Badge>
          <span className="typo-label-m text-text-secondary">{t(`dashboard.roles.${role}`)}</span>
        </div>
      </div>

      <StatusNotice
        status={details.status}
        role={role}
        rejectionReason={details.rejection_reason}
        blockReason={details.block_reason}
      />

      {details.status === 'approved' && (
        <ApprovedOverview
          role={role}
          averageRating={details.average_rating}
          reviewsCount={details.reviews_count}
        />
      )}
    </>
  )
}

function DashboardSkeleton() {
  const { t } = useTranslation('org')

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t('dashboard.loading')}
      className="flex flex-col gap-4"
    >
      <Skeleton unsized className="h-8 w-72" />
      <Skeleton unsized className="h-4 w-48" />
      <Skeleton shape="block" />
    </div>
  )
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation('org')

  return (
    <Alert
      tone="danger"
      title={t('dashboard.loadError')}
      action={
        <Button variant="secondary" size="m" onClick={onRetry}>
          {t('dashboard.retry')}
        </Button>
      }
    />
  )
}
