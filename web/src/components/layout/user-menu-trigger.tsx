import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/utils'

export interface UserMenuItem {
  key: string
  label: string
  href?: string
  onSelect?: () => void
}

export interface UserMenuTriggerProps {
  name: string
  initials: string
  items: UserMenuItem[]
}

const MENU_ITEM_CLASS =
  'block w-full px-4 py-2 text-left text-sm font-semibold text-ink-900 hover:bg-brand-subtle hover:text-brand focus-visible:shadow-focus-ring'

export function UserMenuTrigger({ name, initials, items }: UserMenuTriggerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        buttonRef.current?.focus()
      }
    }

    function handleMouseDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('mousedown', handleMouseDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('mousedown', handleMouseDown)
    }
  }, [isOpen])

  function handleItemClick(item: UserMenuItem) {
    setIsOpen(false)
    item.onSelect?.()
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'flex items-center gap-2 rounded-full border bg-surface-raised px-2 py-1 focus-visible:shadow-focus-ring',
          isOpen ? 'border-brand' : 'border-ink-200 hover:border-accent',
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-subtle text-xs font-bold text-brand">
          {initials}
        </span>
        <span className="text-sm font-semibold text-ink-900">{name}</span>
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" className="text-ink-600" />
      </button>
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-48 rounded-md border border-ink-200 bg-surface-raised py-2 shadow-elevation-2"
        >
          {items.map((item) =>
            item.href ? (
              <Link
                key={item.key}
                role="menuitem"
                to={item.href}
                onClick={() => setIsOpen(false)}
                className={MENU_ITEM_CLASS}
              >
                {item.label}
              </Link>
            ) : (
              <button
                key={item.key}
                role="menuitem"
                type="button"
                onClick={() => handleItemClick(item)}
                className={MENU_ITEM_CLASS}
              >
                {item.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  )
}
