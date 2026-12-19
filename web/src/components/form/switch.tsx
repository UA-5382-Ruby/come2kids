import { useId } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import { cn } from '@/utils'

export interface SwitchProps extends Omit<ComponentPropsWithRef<'input'>, 'type' | 'role'> {
  label?: ReactNode
  error?: string
  containerClassName?: string
}

export function Switch({
  id,
  label,
  error,
  disabled,
  className,
  containerClassName,
  'aria-describedby': ariaDescribedBy,
  ...props
}: SwitchProps) {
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
          role="switch"
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn('peer sr-only', className)}
          {...props}
        />

        <span
          aria-hidden="true"
          className={cn(
            'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 p-0.5 transition-colors',
            'peer-focus-visible:shadow-focus-ring peer-checked:[&>span]:translate-x-5',
            disabled
              ? 'border-ink-200 bg-surface-muted'
              : cn(
                  'bg-surface-raised',
                  error
                    ? 'border-danger group-hover:border-danger'
                    : 'border-ink-400 group-hover:border-accent group-hover:bg-accent-subtle',
                  'peer-checked:border-accent peer-checked:bg-accent-subtle',
                  'peer-checked:group-hover:bg-accent',
                  'peer-checked:[&>span]:bg-accent peer-checked:group-hover:[&>span]:bg-brand',
                ),
          )}
        >
          <span
            className={cn(
              'pointer-events-none block h-5 w-5 rounded-full transition-all',
              disabled ? 'bg-ink-400' : 'bg-ink-400 group-hover:bg-accent',
            )}
          />
        </span>

        {label && (
          <span className={cn('text-base leading-normal text-ink-900', disabled && 'text-ink-400')}>
            {label}
          </span>
        )}
      </label>

      {error && (
        <p id={errorId} role="alert" className="pl-15 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
