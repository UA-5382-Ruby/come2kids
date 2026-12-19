import { useState } from 'react'

import { cn } from '@/utils'

import { EyeIcon, EyeOffIcon, LockIcon } from '../ui/icons'
import { Input } from './input'
import type { InputProps } from './input'

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightSlot'> {
  showPasswordLabel?: string
  hidePasswordLabel?: string
}

/**
 * Password input with a visibility toggle button.
 *
 * Does not set `autoComplete` by default — callers should pass
 * `autoComplete="current-password"` on login forms and
 * `autoComplete="new-password"` on registration and password confirmation fields
 * so password managers behave consistently.
 */
export function PasswordInput({
  leftIcon = <LockIcon />,
  disabled,
  showPasswordLabel = 'Показати пароль',
  hidePasswordLabel = 'Сховати пароль',
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <Input
      type={isVisible ? 'text' : 'password'}
      leftIcon={leftIcon}
      disabled={disabled}
      rightSlot={
        <button
          type="button"
          disabled={disabled}
          aria-label={isVisible ? hidePasswordLabel : showPasswordLabel}
          onClick={() => setIsVisible((prev) => !prev)}
          className={cn(
            'inline-flex cursor-pointer items-center justify-center rounded-full p-1 text-ink-900 transition-colors',
            'hover:text-brand focus-visible:shadow-focus-ring focus-visible:outline-none',
            'disabled:cursor-not-allowed disabled:text-ink-400',
          )}
        >
          {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
      {...props}
    />
  )
}
