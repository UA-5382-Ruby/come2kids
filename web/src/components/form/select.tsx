import { useId, useState } from 'react'
import type { ComponentPropsWithRef } from 'react'

import { cn } from '@/utils'

import { ChevronDownIcon } from '../ui/icons'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends ComponentPropsWithRef<'select'> {
  label?: string
  error?: string
  helperText?: string
  placeholder?: string
  options?: readonly SelectOption[]
  containerClassName?: string
}

export function Select({
  id,
  label,
  error,
  helperText,
  placeholder,
  options,
  disabled,
  value,
  defaultValue,
  onChange,
  className,
  containerClassName,
  children,
  'aria-describedby': ariaDescribedBy,
  ...props
}: SelectProps) {
  const generatedId = useId()
  const selectId = id ?? generatedId
  const errorId = `${selectId}-error`
  const helperId = `${selectId}-helper`

  const [uncontrolledValue, setUncontrolledValue] = useState(() => {
    if (defaultValue !== undefined) {
      return String(defaultValue)
    }
    if (placeholder !== undefined) {
      return ''
    }
    return options?.[0]?.value ?? ''
  })
  const isControlled = value !== undefined
  const currentValue = isControlled ? String(value) : uncontrolledValue
  const isFilled = placeholder === undefined || currentValue.length > 0
  const isPlaceholderSelected = placeholder !== undefined && currentValue === ''
  const placeholderDefault = !isControlled && placeholder !== undefined ? '' : undefined

  const describedBy =
    [ariaDescribedBy, error ? errorId : helperText ? helperId : undefined]
      .filter(Boolean)
      .join(' ') || undefined

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      {label && (
        <label
          htmlFor={selectId}
          className={cn('text-sm font-medium text-ink-900', disabled && 'text-ink-400')}
        >
          {label}
        </label>
      )}

      <div className="relative">
        <select
          id={selectId}
          disabled={disabled}
          value={value}
          defaultValue={defaultValue ?? placeholderDefault}
          onChange={(event) => {
            if (!isControlled) {
              setUncontrolledValue(event.target.value)
            }
            onChange?.(event)
          }}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-[50px] w-full cursor-pointer appearance-none rounded-full border-2 bg-surface-raised pl-5 pr-12 text-base leading-normal transition-colors',
            'focus:shadow-focus-ring focus:outline-none',
            isPlaceholderSelected ? 'text-ink-600' : 'text-ink-900',
            disabled
              ? 'cursor-not-allowed border-ink-200 bg-surface-muted text-ink-400'
              : error
                ? 'border-danger hover:border-danger focus:border-danger'
                : cn(
                    isFilled ? 'border-ink-900' : 'border-ink-400',
                    'hover:border-accent focus:border-brand',
                  ),
            className,
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((option) => (
                <option key={option.value} value={option.value} disabled={option.disabled}>
                  {option.label}
                </option>
              ))
            : children}
        </select>

        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 flex items-center pr-5 text-ink-600',
            disabled && 'text-ink-400',
          )}
        >
          <ChevronDownIcon />
        </span>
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
