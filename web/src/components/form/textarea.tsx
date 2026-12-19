import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { ComponentPropsWithRef } from 'react'

import { cn } from '@/utils'

import { getFieldBorderClasses } from './field-styles'

function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n?/g, '\n')
}

export interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  label?: string
  error?: string
  helperText?: string
  showCount?: boolean
  containerClassName?: string
}

export function Textarea({
  ref,
  id,
  label,
  error,
  helperText,
  showCount,
  maxLength,
  disabled,
  value,
  defaultValue,
  onChange,
  rows = 4,
  className,
  containerClassName,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextareaProps) {
  const generatedId = useId()
  const textareaId = id ?? generatedId
  const errorId = `${textareaId}-error`
  const helperId = `${textareaId}-helper`
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [uncontrolledValue, setUncontrolledValue] = useState(() =>
    defaultValue !== undefined ? String(defaultValue) : '',
  )
  const isControlled = value !== undefined
  const currentValue = normalizeLineEndings(isControlled ? String(value) : uncontrolledValue)
  const isFilled = currentValue.length > 0
  const shouldShowCount = showCount ?? maxLength !== undefined
  const isOverLimit = maxLength !== undefined && currentValue.length > maxLength

  useEffect(() => {
    if (isControlled) return
    const form = textareaRef.current?.form
    if (!form) return

    const handleReset = () => {
      queueMicrotask(() => {
        if (textareaRef.current) {
          setUncontrolledValue(textareaRef.current.value)
        }
      })
    }

    form.addEventListener('reset', handleReset)
    return () => form.removeEventListener('reset', handleReset)
  }, [isControlled])

  const setTextareaRef = useCallback(
    (node: HTMLTextAreaElement | null) => {
      textareaRef.current = node

      if (!node) {
        if (typeof ref === 'function') {
          ref(null)
        } else if (ref) {
          ref.current = null
        }
        return
      }

      if (typeof ref === 'function') {
        const cleanup = ref(node)
        return () => {
          textareaRef.current = null
          if (typeof cleanup === 'function') {
            cleanup()
          } else {
            ref(null)
          }
        }
      }

      if (ref) {
        ref.current = node
      }

      return () => {
        textareaRef.current = null
        if (ref) {
          ref.current = null
        }
      }
    },
    [ref],
  )

  const describedBy =
    [ariaDescribedBy, error ? errorId : helperText ? helperId : undefined]
      .filter(Boolean)
      .join(' ') || undefined

  const hasFooter = Boolean(error || helperText || shouldShowCount)

  return (
    <div className={cn('flex flex-col gap-2', containerClassName)}>
      {label && (
        <label
          htmlFor={textareaId}
          className={cn('text-sm font-medium text-ink-900', disabled && 'text-ink-400')}
        >
          {label}
        </label>
      )}

      <textarea
        ref={setTextareaRef}
        id={textareaId}
        rows={rows}
        maxLength={maxLength}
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
          'min-h-[120px] w-full resize-y rounded-lg border-2 bg-surface-raised px-5 py-3.5 text-base leading-normal text-ink-900 transition-colors',
          'placeholder:text-ink-600 focus:shadow-focus-ring focus:outline-none',
          'disabled:cursor-not-allowed disabled:text-ink-400 disabled:placeholder:text-ink-400',
          getFieldBorderClasses({ disabled, error, isFilled, focusMode: 'focus' }),
          className,
        )}
        {...props}
      />

      {hasFooter && (
        <div className="flex items-start justify-between gap-3 px-2">
          <div className="min-w-0 flex-1">
            {error ? (
              <p id={errorId} role="alert" className="text-xs text-danger">
                {error}
              </p>
            ) : (
              helperText && (
                <p id={helperId} className="text-xs text-ink-600">
                  {helperText}
                </p>
              )
            )}
          </div>

          {shouldShowCount && (
            <span
              aria-live="polite"
              className={cn(
                'shrink-0 text-xs tabular-nums',
                disabled ? 'text-ink-400' : error || isOverLimit ? 'text-danger' : 'text-ink-600',
              )}
            >
              {maxLength !== undefined
                ? `${currentValue.length} / ${maxLength}`
                : currentValue.length}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
