import { useTranslation } from 'react-i18next'
import { Link as RouterLink } from 'react-router-dom'
import { Link, Rating } from '@/components/ui'
import type { OrganizationRole } from '@/types'

interface ApprovedOverviewProps {
  role: OrganizationRole
  averageRating: number | null
  reviewsCount: number
}

export function ApprovedOverview({ role, averageRating, reviewsCount }: ApprovedOverviewProps) {
  const { t } = useTranslation('org')

  const links = [
    { to: '/org/events', label: t('dashboard.links.events') },
    { to: '/org/events/new', label: t('dashboard.links.newEvent') },
    {
      to: '/org/settings',
      label:
        role === 'manager' ? t('dashboard.links.settingsReadOnly') : t('dashboard.links.settings'),
    },
    { to: '/org/reviews', label: t('dashboard.links.reviews') },
    { to: '/org/questions', label: t('dashboard.links.questions') },
  ]

  return (
    <>
      <div className="flex flex-col gap-2">
        <h3 className="typo-h4 text-text-primary">{t('dashboard.rating.title')}</h3>
        {averageRating !== null && reviewsCount > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <Rating
              value={averageRating}
              label={t('dashboard.rating.value', { value: averageRating.toFixed(1) })}
            />
            <span aria-hidden="true" className="typo-label-l text-text-primary">
              {averageRating.toFixed(1)}
            </span>
            <span className="typo-body-s text-text-secondary">
              {t('dashboard.rating.reviewsCount', { count: reviewsCount })}
            </span>
          </div>
        ) : (
          <p className="typo-body-s text-text-secondary">{t('dashboard.rating.empty')}</p>
        )}
      </div>

      <nav aria-labelledby="org-quick-links" className="flex flex-col gap-2">
        <h3 id="org-quick-links" className="typo-h4 text-text-primary">
          {t('dashboard.links.title')}
        </h3>
        <ul className="flex flex-wrap gap-x-6 gap-y-3">
          {links.map(({ to, label }) => (
            <li key={to}>
              <Link as={RouterLink} to={to} arrow>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  )
}
