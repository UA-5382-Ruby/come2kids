import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { Alert, Link } from '@/components/ui'
import type { OrganizationRole, OrganizationStatus } from '@/types'

interface StatusNoticeProps {
  status: OrganizationStatus
  role: OrganizationRole
  rejectionReason: string | null
  blockReason: string | null
}

export function StatusNotice({ status, role, rejectionReason, blockReason }: StatusNoticeProps) {
  const { t } = useTranslation('org')
  const isManager = role === 'manager'

  switch (status) {
    case 'pending_approval':
      return (
        <Alert tone="accent" title={t('dashboard.pending.title')}>
          {isManager ? t('dashboard.pending.manager') : t('dashboard.pending.owner')}
        </Alert>
      )
    case 'rejected':
      return (
        <Alert tone="danger" role="status" title={t('dashboard.rejected.title')}>
          {rejectionReason && <p>{t('dashboard.rejected.reason', { reason: rejectionReason })}</p>}
          {isManager && <p>{t('dashboard.rejected.manager')}</p>}
        </Alert>
      )
    case 'blocked':
      return (
        <Alert
          tone="danger"
          role="status"
          title={t('dashboard.blocked.title')}
          action={
            !isManager && (
              <Link as={RouterLink} to="/blocked" arrow>
                {t('dashboard.blocked.appeal')}
              </Link>
            )
          }
        >
          {blockReason && <p>{t('dashboard.blocked.reason', { reason: blockReason })}</p>}
          {isManager && <p>{t('dashboard.blocked.manager')}</p>}
        </Alert>
      )
    case 'approved':
      return (
        <Alert tone="success" title={t('dashboard.approved.title')}>
          {t('dashboard.approved.description')}
        </Alert>
      )
  }
}
