import { useTranslation } from 'react-i18next'

import '@/i18n'
import { cn } from '@/utils'

import { MinusIcon, PlusIcon } from './form-icons'

export interface QuantityStepperProps {
  value: number
  onChange: (next: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
  label?: string
  decreaseLabel?: string
  increaseLabel?: string
  className?: string
}

const BUTTON_BASE_CLASS =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors focus-visible:shadow-focus-ring focus-visible:outline-none'

function getButtonClasses(isDisabled: boolean) {
  return isDisabled
    ? 'cursor-not-allowed border-ink-200 bg-surface-raised text-ink-400'
    : 'cursor-pointer border-accent bg-surface-raised text-ink-900 hover:border-accent-hover hover:bg-accent-subtle active:border-accent-pressed'
}

export function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  step = 1,
  disabled = false,
  label,
  decreaseLabel,
  increaseLabel,
  className,
}: QuantityStepperProps) {
  const { t } = useTranslation()

  const isMinReached = value <= min
  const isMaxReached = value >= max
  const isDecreaseDisabled = disabled || isMinReached
  const isIncreaseDisabled = disabled || isMaxReached

  function handleDecrease() {
    if (isDecreaseDisabled) return
    onChange(Math.max(min, value - step))
  }

  function handleIncrease() {
    if (isIncreaseDisabled) return
    onChange(Math.min(max, value + step))
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-3', className)}
    >
      <button
        type="button"
        disabled={isDecreaseDisabled}
        aria-label={decreaseLabel ?? t('form.decreaseQuantity')}
        onClick={handleDecrease}
        className={cn(BUTTON_BASE_CLASS, getButtonClasses(isDecreaseDisabled))}
      >
        <MinusIcon />
      </button>

      <span
        aria-live="polite"
        className={cn(
          'min-w-[2ch] text-center font-heading text-xl font-bold tabular-nums',
          disabled ? 'text-ink-400' : 'text-ink-900',
        )}
      >
        {value}
      </span>

      <button
        type="button"
        disabled={isIncreaseDisabled}
        aria-label={increaseLabel ?? t('form.increaseQuantity')}
        onClick={handleIncrease}
        className={cn(BUTTON_BASE_CLASS, getButtonClasses(isIncreaseDisabled))}
      >
        <PlusIcon />
      </button>
    </div>
  )
}
