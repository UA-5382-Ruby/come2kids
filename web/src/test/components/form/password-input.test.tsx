import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { PasswordInput } from '@/components'

describe('PasswordInput', () => {
  it('renders masked password input by default and toggles visibility', async () => {
    const user = userEvent.setup()

    render(<PasswordInput label="Пароль" placeholder="Введіть пароль" />)

    const input = screen.getByLabelText('Пароль')
    const toggle = screen.getByRole('button', { name: 'Показати пароль' })

    expect(input).toHaveAttribute('type', 'password')
    expect(toggle).not.toHaveAttribute('aria-pressed')

    await user.click(toggle)

    expect(input).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Сховати пароль' })).toBeInTheDocument()
    expect(toggle).not.toHaveAttribute('aria-pressed')

    await user.click(toggle)

    expect(input).toHaveAttribute('type', 'password')
  })

  it('forwards error state to the underlying input', () => {
    render(<PasswordInput label="Пароль" error="Перевірте пароль" />)

    const input = screen.getByLabelText('Пароль')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('Перевірте пароль')
  })

  it('disables both input and visibility toggle when disabled', () => {
    render(<PasswordInput label="Пароль" disabled />)

    expect(screen.getByLabelText('Пароль')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Показати пароль' })).toBeDisabled()
  })
})
