import { NavLink } from 'react-router-dom'
import { cn } from '@/utils'

export interface HeaderNavItem {
  label: string
  href: string
}

export interface HeaderNavProps {
  items: HeaderNavItem[]
  ariaLabel: string
}

export function HeaderNav({ items, ariaLabel }: HeaderNavProps) {
  return (
    <nav aria-label={ariaLabel} className="flex items-center gap-8">
      {items.map((item) => (
        <NavLink
          key={item.href}
          to={item.href}
          className={({ isActive }) =>
            cn(
              'relative text-base font-semibold leading-[1.4] focus-visible:rounded-sm focus-visible:shadow-focus-ring',
              isActive ? 'text-brand' : 'text-ink-900 hover:text-brand',
            )
          }
        >
          {({ isActive }) => (
            <>
              {item.label}
              {isActive && (
                <span className="absolute -bottom-1.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent" />
              )}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
