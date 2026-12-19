import { SidebarItem } from './sidebar-item'
import type { SidebarItem as SidebarItemData } from './sidebar-item'

export interface SidebarProps {
  items: SidebarItemData[]
  labels: Record<string, string>
  ariaLabel: string
}

export function Sidebar({ items, labels, ariaLabel }: SidebarProps) {
  return (
    <nav aria-label={ariaLabel} className="w-[282px] shrink-0">
      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.key}>
            <SidebarItem item={item} label={labels[item.key] ?? item.key} />
          </li>
        ))}
      </ul>
    </nav>
  )
}
