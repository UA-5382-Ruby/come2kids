import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils'

export interface SidebarItem {
  key: string
  href: string
  icon: LucideIcon
  count?: number
  end?: boolean
}

export interface SidebarItemProps {
  item: SidebarItem
  label: string
}

export function SidebarItem({ item, label }: SidebarItemProps) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.href}
      end={item.end}
      className={({ isActive }) =>
        cn(
          'relative flex items-center gap-3 rounded-md px-4 py-2.5 text-base font-semibold transition-colors focus-visible:shadow-focus-ring',
          isActive
            ? 'bg-brand-subtle text-brand'
            : 'text-ink-900 hover:bg-surface-subtle hover:text-brand',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute left-0 top-0 h-full w-1 rounded-full bg-brand" />}
          <Icon size={24} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span className="flex-1">{label}</span>
          {item.count !== undefined && (
            <span className="rounded-full bg-brand-subtle px-2 py-0.5 text-xs font-bold text-brand">
              {item.count}
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}
