import { useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import { cn } from '@/utils'

import { CheckIcon } from './form-icons'

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label?: ReactNode
  error?: string
  containerClassName?: string
}

export function Checkbox({
  id,
  label,
  error,
  disabled,
  className,
  containerClassName,
  'aria-describedby': ariaDescribedBy,
  ...props
}: CheckboxProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  const describedBy =
    [ariaDescribedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      <label
        htmlFor={inputId}
        className={cn(
          'group inline-flex w-fit items-center gap-3 select-none',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        )}
      >
        <input
          id={inputId}
          type="checkbox"
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn('peer sr-only', className)}
          {...props}
        />

        <span
          aria-hidden="true"
          className={cn(
            'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border-2 transition-colors',
            'peer-focus-visible:shadow-focus-ring',
            disabled
              ? 'border-ink-200 bg-surface-muted text-transparent peer-checked:text-ink-400'
              : cn(
                  'bg-surface-raised text-transparent',
                  error
                    ? 'border-danger group-hover:border-danger'
                    : 'border-ink-400 group-hover:border-accent group-hover:bg-accent-subtle',
                  'peer-checked:border-accent peer-checked:bg-accent peer-checked:text-ink-900',
                  'peer-checked:group-hover:border-accent-hover peer-checked:group-hover:bg-accent-hover',
                ),
          )}
        >
          <CheckIcon />
        </span>

        {label && (
          <span className={cn('text-base leading-normal text-ink-900', disabled && 'text-ink-400')}>
            {label}
          </span>
        )}
      </label>

      {error && (
        <p id={errorId} role="alert" className="pl-9 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
