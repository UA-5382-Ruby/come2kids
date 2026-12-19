import { useState } from 'react'
import { HeaderActions } from './header-actions'
import type { HeaderActionsProps } from './header-actions'
import { HeaderNav } from './header-nav'
import type { HeaderNavItem } from './header-nav'
import { Logo } from './logo'
import { SearchBar } from './search-bar'

export interface AppHeaderProps extends HeaderActionsProps {
  logoAriaLabel: string
  logoInkText: string
  logoVioletText: string
  navAriaLabel: string
  navItems: HeaderNavItem[]
  searchPlaceholder: string
  onSearchSubmit?: (query: string) => void
}

export function AppHeader({
  logoAriaLabel,
  logoInkText,
  logoVioletText,
  navAriaLabel,
  navItems,
  searchPlaceholder,
  onSearchSubmit,
  ...actionsProps
}: AppHeaderProps) {
  const [query, setQuery] = useState('')

  return (
    <header className="sticky top-0 z-40 h-[88px] border-b-2 border-ink-200 bg-surface">
      <div className="mx-auto flex h-full max-w-[1440px] items-center gap-12 px-[120px] py-4">
        <Logo
          ariaLabel={logoAriaLabel}
          inkText={logoInkText}
          violetText={logoVioletText}
          className="text-[32px]"
        />
        <HeaderNav items={navItems} ariaLabel={navAriaLabel} />
        <SearchBar
          placeholder={searchPlaceholder}
          value={query}
          onChange={setQuery}
          onSubmit={(value) => onSearchSubmit?.(value)}
          className="min-w-0 flex-1"
        />
        <HeaderActions {...actionsProps} />
      </div>
    </header>
  )
}
