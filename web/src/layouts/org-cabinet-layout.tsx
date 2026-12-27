import {
  ArrowLeft,
  Calendar,
  LayoutDashboard,
  MessageCircle,
  Settings,
  Star,
  Users,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Outlet, useMatch } from 'react-router-dom'

import { useActiveOrganization } from '@/context/active-organization-context'
import { ActiveOrganizationProvider } from '@/context/active-organization-provider'

import { CabinetLayout, type CabinetNavItem } from './cabinet-layout'

function OrgCabinetShell() {
  const { t } = useTranslation('org')
  const { active, memberships, isLoading, isError } = useActiveOrganization()
  const isCreatePage = useMatch('/org/new') !== null
  const isDashboard = useMatch({ path: '/org', end: true }) !== null

  // Someone without an organization creates the first one on a page of its own, and sees an
  // offer to do so on the dashboard instead of a sidebar of pages that are not theirs yet.
  const hasNoOrganization = memberships.length === 0
  const isStandalone =
    (isCreatePage && hasNoOrganization) ||
    (isDashboard && hasNoOrganization && !isLoading && !isError)
  if (isStandalone) {
    return (
      <div className="mx-auto flex w-full max-w-content flex-col px-6 pt-16 pb-24 xl:px-0">
        <Outlet />
      </div>
    )
  }

  const items: CabinetNavItem[] = [
    { to: '/org', label: t('sidebar.dashboard'), icon: LayoutDashboard, end: true },
    { to: '/org/events', label: t('sidebar.events'), icon: Calendar },
    { to: '/org/managers', label: t('sidebar.managers'), icon: Users },
    { to: '/org/questions', label: t('sidebar.questions'), icon: MessageCircle },
    { to: '/org/reviews', label: t('sidebar.reviews'), icon: Star },
    { to: '/org/settings', label: t('sidebar.settings'), icon: Settings },
  ]
  const footerItems: CabinetNavItem[] = [
    { to: '/account/profile', label: t('sidebar.back'), icon: ArrowLeft },
  ]

  return (
    <CabinetLayout
      eyebrow={t('sidebar.eyebrow')}
      title={active?.organization.name ?? '…'}
      navLabel={t('sidebar.ariaLabel')}
      items={items}
      footerItems={footerItems}
    />
  )
}

/** Organization cabinet shell: sidebar around the nested route, with the active organization. */
export function OrgCabinetLayout() {
  return (
    <ActiveOrganizationProvider>
      <OrgCabinetShell />
    </ActiveOrganizationProvider>
  )
}
