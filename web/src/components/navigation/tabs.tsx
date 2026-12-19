import { useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { TabItem } from './tab-item'

export interface Tab {
  value: string
  label: string
}

export interface TabsProps {
  items: Tab[]
  value: string
  onChange: (value: string) => void
  ariaLabel: string
}

export function Tabs({ items, value, onChange, ariaLabel }: TabsProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const activeValue = items.some((item) => item.value === value) ? value : items[0]?.value

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    event.preventDefault()

    const currentIndex = items.findIndex((item) => item.value === activeValue)
    let nextIndex = currentIndex
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % items.length
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + items.length) % items.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = items.length - 1

    const next = items[nextIndex]
    if (!next) return
    onChange(next.value)
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    buttons?.[nextIndex]?.focus()
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className="flex items-center gap-8 border-b border-ink-200"
    >
      {items.map((item) => (
        <TabItem
          key={item.value}
          label={item.label}
          active={item.value === activeValue}
          onSelect={() => onChange(item.value)}
        />
      ))}
    </div>
  )
}
