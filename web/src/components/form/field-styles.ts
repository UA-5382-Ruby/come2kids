import { cn } from '@/utils'

export function getFieldBorderClasses({
  disabled,
  error,
  isFilled,
  focusMode = 'focus',
}: {
  disabled?: boolean
  error?: string
  isFilled?: boolean
  focusMode?: 'focus' | 'focus-within'
}) {
  if (disabled) {
    return 'cursor-not-allowed border-ink-200 bg-surface-muted'
  }

  if (error) {
    return focusMode === 'focus-within'
      ? 'border-danger hover:border-danger focus-within:border-danger'
      : 'border-danger hover:border-danger focus:border-danger'
  }

  return cn(
    isFilled ? 'border-ink-900' : 'border-ink-400',
    focusMode === 'focus-within'
      ? 'hover:border-accent focus-within:border-brand'
      : 'hover:border-accent focus:border-brand',
  )
}
