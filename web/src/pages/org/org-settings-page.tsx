import { Building2, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'

import { LogoSection, SettingsForm } from '@/components/org'
import { Alert, Button, EmptyState, Link, Skeleton } from '@/components/ui'
import { useActiveOrganization } from '@/context/active-organization-context'
import { useAsyncData } from '@/hooks/use-async-data'
import { organizationService } from '@/services/organization-service'
import type { OrganizationDetails, UpdateOrganizationInput } from '@/types'
import { readSessionToken } from '@/utils'

function PageShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation('org')

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-8">
      <h1 className="typo-h2 text-text-primary">{t('settings.title')}</h1>
      {children}
    </section>
  )
}

function LoadingState() {
  const { t } = useTranslation('common')

  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-6">
      <span className="sr-only">{t('states.loading')}</span>
      <Skeleton shape="block" />
      <Skeleton shape="block" />
    </div>
  )
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation(['org', 'common'])

  return (
    <Alert
      tone="danger"
      action={
        <Button variant="ghost" size="m" onClick={onRetry}>
          {t('common:actions.retry')}
        </Button>
      }
    >
      {t('org:settings.loadError')}
    </Alert>
  )
}

function ReadOnlyNotice({ organization }: { organization: OrganizationDetails }) {
  const { t } = useTranslation('org')

  if (organization.status !== 'blocked') {
    return <Alert>{t('settings.readOnly.manager')}</Alert>
  }

  return (
    <Alert
      tone="danger"
      role="status"
      icon={<TriangleAlert />}
      action={
        <Link as={RouterLink} to="/blocked">
          {t('settings.readOnly.link')}
        </Link>
      }
    >
      <p>{t('settings.readOnly.blocked')}</p>
      {organization.block_reason && (
        <p>{t('settings.readOnly.reason', { reason: organization.block_reason })}</p>
      )}
    </Alert>
  )
}

function OrganizationSettings({ id }: { id: number }) {
  const { refetch } = useActiveOrganization()
  const { data, error, isLoading, reload } = useAsyncData(() => organizationService.get(id), [id])
  const organization = data?.data

  // Refreshes what shows the saved data: the sidebar title and status, and the form itself.
  // Skipped when the session changed meanwhile: the answer belongs to the previous user.
  const afterMutation = async <T,>(session: string | null, request: Promise<T>) => {
    const response = await request
    if (readSessionToken() === session) {
      refetch()
      reload()
    }
    return response
  }

  // A failed background reload keeps the form and the user's edits.
  if (!organization) {
    return error && !isLoading ? <LoadError onRetry={reload} /> : <LoadingState />
  }

  const readOnly = organization.role === 'manager' || organization.status === 'blocked'

  const save = async (input: UpdateOrganizationInput) =>
    (await afterMutation(readSessionToken(), organizationService.update(id, input))).data

  return (
    <>
      {readOnly && <ReadOnlyNotice organization={organization} />}
      <LogoSection
        organization={organization}
        readOnly={readOnly}
        onUpload={(file) =>
          afterMutation(readSessionToken(), organizationService.uploadLogo(id, file))
        }
        onDelete={() => afterMutation(readSessionToken(), organizationService.deleteLogo(id))}
      />
      <SettingsForm organization={organization} readOnly={readOnly} onSave={save} />
    </>
  )
}

export function OrgSettingsPage() {
  const { t } = useTranslation('org')
  const { active, isLoading, isError, refetch } = useActiveOrganization()

  const renderContent = () => {
    if (isLoading) return <LoadingState />
    if (isError) return <LoadError onRetry={refetch} />
    if (!active) {
      return (
        <EmptyState
          className="self-center"
          icon={<Building2 />}
          title={t('settings.noOrganization.title')}
          description={t('settings.noOrganization.description')}
          action={
            <Link as={RouterLink} to="/org/new" arrow>
              {t('settings.noOrganization.action')}
            </Link>
          }
        />
      )
    }
    // Keyed so switching organizations starts with a fresh form.
    return <OrganizationSettings key={active.organization.id} id={active.organization.id} />
  }

  return <PageShell>{renderContent()}</PageShell>
}
