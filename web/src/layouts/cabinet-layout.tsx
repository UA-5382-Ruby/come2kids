import type { ReactNode } from 'react'
import { AppHeader, Sidebar } from '@/components'
import type { SidebarItem } from '@/components'
import { headerStrings, logoStrings, sidebarStrings } from './strings'

export interface CabinetLayoutProps {
  children: ReactNode
  sidebarItems: SidebarItem[]
  sidebarLabels: Record<string, string>
}

export function CabinetLayout({ children, sidebarItems, sidebarLabels }: CabinetLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        logoAriaLabel={logoStrings.ariaLabel}
        logoInkText={logoStrings.inkText}
        logoVioletText={logoStrings.violetText}
        {...headerStrings}
      />
      <div className="mx-auto flex w-full max-w-content flex-1 gap-6 py-8">
        <Sidebar items={sidebarItems} labels={sidebarLabels} ariaLabel={sidebarStrings.ariaLabel} />
        <main className="w-[894px]">{children}</main>
      </div>
    </div>
  )
}
