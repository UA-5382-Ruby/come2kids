import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Input, MailIcon } from '@/components'

describe('Input', () => {
  it('connects label with input and accepts user typing', async () => {
    const user = userEvent.setup()

    render(<Input label="Email" placeholder="name@example.com" />)

    const input = screen.getByLabelText('Email')
    expect(input).toHaveAttribute('placeholder', 'name@example.com')

    await user.type(input, 'olena@gmail.com')
    expect(input).toHaveValue('olena@gmail.com')
  })

  it('updates filled border style when typing and clearing an uncontrolled input', async () => {
    const user = userEvent.setup()

    render(<Input label="Email" />)

    const input = screen.getByLabelText('Email')
    expect(input.parentElement).toHaveClass('border-ink-400')

    await user.type(input, 'a')
    expect(input.parentElement).toHaveClass('border-ink-900')

    await user.clear(input)
    expect(input.parentElement).toHaveClass('border-ink-400')
  })

  it('shows error message with alert role and sets aria attributes', () => {
    render(
      <Input
        id="email-field"
        label="Email"
        helperText="Введіть робочу пошту"
        error="Некоректний email"
      />,
    )

    const input = screen.getByLabelText('Email')
    const alert = screen.getByRole('alert')

    expect(alert).toHaveTextContent('Некоректний email')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'email-field-error')
    expect(screen.queryByText('Введіть робочу пошту')).not.toBeInTheDocument()
  })

  it('shows helperText when there is no error', () => {
    render(<Input id="name-field" label="Імʼя" helperText="Мінімум 2 символи" />)

    const input = screen.getByLabelText('Імʼя')
    expect(screen.getByText('Мінімум 2 символи')).toBeInTheDocument()
    expect(input).toHaveAttribute('aria-describedby', 'name-field-helper')
    expect(input).not.toHaveAttribute('aria-invalid')
  })

  it('renders leftIcon and rightSlot', () => {
    render(
      <Input
        label="Email"
        leftIcon={<MailIcon data-testid="mail-icon" />}
        rightSlot={<button type="button">Clear</button>}
      />,
    )

    expect(screen.getByTestId('mail-icon')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument()
  })

  it('applies strong border when filled and muted state when disabled', () => {
    const { rerender } = render(<Input label="Email" value="olena@gmail.com" onChange={() => {}} />)

    const input = screen.getByLabelText('Email')
    expect(input.parentElement).toHaveClass('border-ink-900')

    rerender(<Input label="Email" value="olena@gmail.com" onChange={() => {}} disabled />)
    expect(input).toBeDisabled()
    expect(screen.getByText('Email')).toHaveClass('text-ink-400')
    expect(input.parentElement).toHaveClass('bg-surface-muted', 'border-ink-200')
  })
})
