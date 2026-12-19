import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/context'
import type { AuthUser } from '@/types'
import { LanguageSwitcher } from './language-switcher'
import { UserMenuTrigger } from './user-menu-trigger'
import type { UserMenuItem } from './user-menu-trigger'

export interface HeaderActionsProps {
  loginLabel: string
  loginHref: string
  registerLabel: string
  registerHref: string
  moderatorBadgeLabel: string
  organizationLabel: string
  organizationHref: string
  profileLabel: string
  profileHref: string
  ticketsLabel: string
  ticketsHref: string
  logoutLabel: string
}

const LOGIN_LINK_CLASS =
  'rounded-full border border-brand px-5 py-2 font-heading text-base font-medium leading-none text-brand hover:bg-brand-subtle focus-visible:rounded-full focus-visible:shadow-focus-ring'
const REGISTER_LINK_CLASS =
  'rounded-full bg-accent px-5 py-2 font-heading text-base font-medium leading-none text-on-accent hover:bg-accent-hover focus-visible:rounded-full focus-visible:shadow-focus-ring'

function getInitials(user: AuthUser): string {
  const first = user.first_name?.trim().charAt(0) ?? ''
  const last = user.last_name?.trim().charAt(0) ?? ''
  return `${first}${last}`.toUpperCase() || user.email.charAt(0).toUpperCase()
}

export function HeaderActions({
  loginLabel,
  loginHref,
  registerLabel,
  registerHref,
  moderatorBadgeLabel,
  organizationLabel,
  organizationHref,
  profileLabel,
  profileHref,
  ticketsLabel,
  ticketsHref,
  logoutLabel,
}: HeaderActionsProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  if (!user) {
    return (
      <div className="ml-auto flex items-center gap-4">
        <LanguageSwitcher />
        <NavLink to={loginHref} className={LOGIN_LINK_CLASS}>
          {loginLabel}
        </NavLink>
        <NavLink to={registerHref} className={REGISTER_LINK_CLASS}>
          {registerLabel}
        </NavLink>
      </div>
    )
  }

  const items: UserMenuItem[] = [
    { key: 'profile', label: profileLabel, href: profileHref },
    { key: 'tickets', label: ticketsLabel, href: ticketsHref },
    {
      key: 'logout',
      label: logoutLabel,
      onSelect: () => {
        logout()
        void navigate('/')
      },
    },
  ]

  return (
    <div className="ml-auto flex items-center gap-4">
      <LanguageSwitcher />
      {user.platform_role === 'moderator' && (
        <span className="rounded-full bg-brand-subtle px-3 py-1 text-xs font-semibold text-brand">
          {moderatorBadgeLabel}
        </span>
      )}
      {user.platform_role === 'organizer' && (
        <NavLink
          to={organizationHref}
          className="font-heading text-base font-medium leading-none text-brand hover:text-brand-hover focus-visible:rounded-sm focus-visible:shadow-focus-ring"
        >
          {organizationLabel}
        </NavLink>
      )}
      <UserMenuTrigger
        name={user.first_name || user.email}
        initials={getInitials(user)}
        items={items}
      />
    </div>
  )
}
