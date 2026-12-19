import { cn } from '@/utils'

export interface TabItemProps {
  label: string
  active: boolean
  onSelect: () => void
}

export function TabItem({ label, active, onSelect }: TabItemProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      tabIndex={active ? 0 : -1}
      onClick={onSelect}
      className={cn(
        'relative cursor-pointer pb-3 text-base font-semibold transition-colors focus-visible:rounded-sm focus-visible:shadow-focus-ring',
        active ? 'text-brand' : 'text-ink-900 hover:text-brand',
      )}
    >
      {label}
      {active && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-brand" />}
    </button>
  )
}
