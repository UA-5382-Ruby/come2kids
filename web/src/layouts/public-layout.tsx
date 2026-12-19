import type { ReactNode } from 'react'
import { AppFooter, AppHeader } from '@/components'
import { footerCopyright, footerStrings, headerStrings, logoStrings } from './strings'

export interface PublicLayoutProps {
  children: ReactNode
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        logoAriaLabel={logoStrings.ariaLabel}
        logoInkText={logoStrings.inkText}
        logoVioletText={logoStrings.violetText}
        {...headerStrings}
      />
      <main className="mx-auto w-full max-w-content flex-1">{children}</main>
      <AppFooter
        logoAriaLabel={logoStrings.ariaLabel}
        logoInkText={logoStrings.inkText}
        logoVioletText={logoStrings.violetText}
        brandDescription={footerStrings.brandDescription}
        sections={footerStrings.sections}
        copyright={footerCopyright(new Date().getFullYear())}
      />
    </div>
  )
}
