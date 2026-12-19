import { useId, useState } from 'react'
import type { ComponentPropsWithRef, ReactNode } from 'react'

import { cn } from '@/utils'

export interface InputProps extends ComponentPropsWithRef<'input'> {
  label?: string
  error?: string
  helperText?: string
  leftIcon?: ReactNode
  rightSlot?: ReactNode
  containerClassName?: string
}

/**
 * Reusable text input with label, icons, helper text, and error states.
 *
 * In uncontrolled mode, the filled border styling is tracked via `onChange`, so
 * programmatic value updates that do not fire a `change` event (such as
 * `form.reset()` or mutating the input via a ref) will not update the border
 * state. Use controlled mode (`value` + `onChange`) when programmatic resets
 * are needed.
 */
export function Input({
  id,
  label,
  error,
  helperText,
  leftIcon,
  rightSlot,
  disabled,
  value,
  defaultValue,
  onChange,
  className,
  containerClassName,
  'aria-describedby': ariaDescribedBy,
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const helperId = `${inputId}-helper`

  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    defaultValue !== undefined ? String(defaultValue) : '',
  )
  const isControlled = value !== undefined
  const currentValue = isControlled ? String(value) : uncontrolledValue
  const isFilled = currentValue.length > 0

  const describedBy =
    [ariaDescribedBy, error ? errorId : helperText ? helperId : undefined]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn('text-sm font-medium text-ink-900', disabled && 'text-ink-400')}
        >
          {label}
        </label>
      )}

      <div
        className={cn(
          'flex h-[50px] w-full items-center gap-3 rounded-full border-2 bg-surface-raised px-5 transition-colors',
          'focus-within:shadow-focus-ring',
          disabled
            ? 'cursor-not-allowed border-ink-200 bg-surface-muted'
            : error
              ? 'border-danger hover:border-danger focus-within:border-danger'
              : cn(
                  isFilled ? 'border-ink-900' : 'border-ink-400',
                  'hover:border-accent focus-within:border-brand',
                ),
        )}
      >
        {leftIcon && (
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex shrink-0 items-center text-ink-600',
              disabled && 'text-ink-400',
            )}
          >
            {leftIcon}
          </span>
        )}

        <input
          id={inputId}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue}
          onChange={(event) => {
            if (!isControlled) {
              setUncontrolledValue(event.target.value)
            }
            onChange?.(event)
          }}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            'min-w-0 flex-1 bg-transparent text-base leading-normal text-ink-900',
            'placeholder:text-ink-600 focus:outline-none',
            'disabled:cursor-not-allowed disabled:text-ink-400 disabled:placeholder:text-ink-400',
            className,
          )}
          {...props}
        />

        {rightSlot && <div className="inline-flex shrink-0 items-center">{rightSlot}</div>}
      </div>

      {error ? (
        <p id={errorId} role="alert" className="px-5 text-xs text-danger">
          {error}
        </p>
      ) : (
        helperText && (
          <p id={helperId} className="px-5 text-xs text-ink-600">
            {helperText}
          </p>
        )
      )}
    </div>
  )
}
