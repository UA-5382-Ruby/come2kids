import { NavLink } from 'react-router-dom'
import { cn } from '@/utils'

export interface LogoProps {
  ariaLabel: string
  inkText: string
  violetText: string
  className?: string
}

export function Logo({ ariaLabel, inkText, violetText, className }: LogoProps) {
  return (
    <NavLink
      to="/"
      aria-label={ariaLabel}
      className={cn(
        'font-logo font-bold leading-none focus-visible:rounded-sm focus-visible:shadow-focus-ring',
        className,
      )}
    >
      <span className="text-ink-900">{inkText}</span>
      <span className="text-brand">{violetText}</span>
    </NavLink>
  )
}
