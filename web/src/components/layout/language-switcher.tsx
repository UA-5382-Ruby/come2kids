import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn, useLocale } from '@/utils'
import type { PreferredLocale } from '@/types'

const LOCALES: PreferredLocale[] = ['uk', 'en']

const MENU_ITEM_CLASS =
  'block w-full px-4 py-2 text-left text-sm font-semibold hover:bg-brand-subtle hover:text-brand focus-visible:shadow-focus-ring'

export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale()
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

  function handleSelect(next: PreferredLocale) {
    setLocale(next)
    setIsOpen(false)
    buttonRef.current?.focus()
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
          'flex items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold hover:text-brand focus-visible:shadow-focus-ring',
          isOpen ? 'text-brand' : 'text-ink-900',
        )}
      >
        {locale}
        <ChevronDown size={16} strokeWidth={2} aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-28 rounded-md border border-ink-200 bg-surface-raised py-2 shadow-elevation-2"
        >
          {LOCALES.map((value) => (
            <button
              key={value}
              type="button"
              role="menuitem"
              onClick={() => handleSelect(value)}
              className={cn(MENU_ITEM_CLASS, value === locale ? 'text-brand' : 'text-ink-900')}
            >
              {value}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
