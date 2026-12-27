import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

import { Icon } from '@/components/ui'
import { cn } from '@/utils'

export interface CabinetNavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Counter pill (e.g. items waiting in a queue); hidden when undefined or 0. */
  count?: number
  /** Active only on an exact match, for an item whose path is a prefix of the others (`/org`). */
  end?: boolean
}

export interface CabinetLayoutProps {
  /** Overline above the sidebar title, e.g. "Панель модератора". */
  eyebrow: string
  title: string
  /** Accessible name of the sidebar navigation. */
  navLabel: string
  items: readonly CabinetNavItem[]
  /** Items under a divider, e.g. «До мого кабінету» (Figma S4.* sidebar). */
  footerItems?: readonly CabinetNavItem[]
  /** Page content; defaults to the nested route. */
  children?: ReactNode
}

/**
 * Cabinet template from Figma (03 Layout): 1200px content, 282px sidebar (SidebarItem 516:388)
 * and the rest for the page, 64px top / 96px bottom padding.
 */
export function CabinetLayout({
  eyebrow,
  title,
  navLabel,
  items,
  footerItems,
  children,
}: CabinetLayoutProps) {
  return (
    <div className="mx-auto flex w-full max-w-content items-start gap-6 px-6 pt-16 pb-24 xl:px-0">
      <aside className="flex w-70.5 shrink-0 flex-col gap-1">
        <div className="flex flex-col pb-3 pl-4">
          <p className="typo-overline text-text-muted uppercase">{eyebrow}</p>
          <p className="typo-h3 text-text-primary">{title}</p>
        </div>
        <nav aria-label={navLabel}>
          <ul className="flex flex-col gap-1">
            {items.map((item) => (
              <li key={item.to}>
                <SidebarLink item={item} />
              </li>
            ))}
          </ul>
          {footerItems && footerItems.length > 0 && (
            <>
              <div className="py-3">
                <hr className="border-border-subtle" />
              </div>
              <ul className="flex flex-col gap-1">
                {footerItems.map((item) => (
                  <li key={item.to}>
                    <SidebarLink item={item} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col gap-8">{children ?? <Outlet />}</div>
    </div>
  )
}

export interface PageHeadingProps {
  eyebrow: string
  title: string
  actions?: ReactNode
}

/** Content head of a cabinet page: Overline + H2. */
export function PageHeading({ eyebrow, title, actions }: PageHeadingProps) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div className="flex flex-col gap-3">
        <p className="typo-overline text-text-muted uppercase">{eyebrow}</p>
        <h1 className="typo-h2 text-text-primary">{title}</h1>
      </div>
      {actions}
    </div>
  )
}

/** Figma SidebarItem (516:388): 22px icon, Label/M, optional counter; active = pink pill. */
function SidebarLink({ item }: { item: CabinetNavItem }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'typo-label-m flex min-h-12 items-center gap-3 rounded-full px-4 py-3 transition-colors',
          'focus-visible:shadow-focus-ring focus-visible:outline-none',
          isActive
            ? 'bg-bg-accent-subtle text-text-brand'
            : 'text-text-secondary hover:bg-bg-subtle',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            icon={item.icon}
            className={cn('size-5.5', isActive ? 'text-icon-brand' : 'text-icon-primary')}
          />
          <span className="flex-1">{item.label}</span>
          {item.count ? (
            <span
              className={cn(
                'typo-label-s inline-flex h-6 min-w-7 items-center justify-center rounded-full px-2 text-text-primary',
                isActive ? 'bg-bg-accent' : 'bg-bg-subtle',
              )}
            >
              {item.count}
            </span>
          ) : null}
        </>
      )}
    </NavLink>
  )
}
