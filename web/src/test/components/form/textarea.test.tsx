import { fireEvent, render, screen } from '@testing-library/react'
import { Textarea } from '@/components'

describe('Textarea', () => {
  it('renders label, placeholder, and updates filled state in uncontrolled mode', () => {
    render(<Textarea label="Повідомлення" placeholder="Опишіть ситуацію..." />)

    const field = screen.getByLabelText('Повідомлення')
    expect(field).toHaveAttribute('placeholder', 'Опишіть ситуацію...')
    expect(field).toHaveClass('border-ink-400')

    fireEvent.change(field, { target: { value: 'Тест' } })
    expect(field).toHaveClass('border-ink-900')
  })

  it('displays character counter when maxLength is set', () => {
    render(<Textarea label="Відгук" maxLength={200} defaultValue="Привіт" />)

    expect(screen.getByText('6 / 200')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Відгук'), { target: { value: 'Привіт світ' } })
    expect(screen.getByText('11 / 200')).toBeInTheDocument()
  })

  it('displays raw character count when showCount is enabled without maxLength', () => {
    render(<Textarea label="Коментар" showCount value="Опис" onChange={() => {}} />)

    expect(screen.getByText('4')).toBeInTheDocument()
  })

  it('shows error message instead of helperText and sets aria-invalid', () => {
    render(
      <Textarea
        id="appeal-msg"
        label="Повідомлення"
        helperText="До 2000 символів"
        error="Повідомлення не може бути порожнім"
      />,
    )

    const field = screen.getByLabelText('Повідомлення')
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(field).toHaveAttribute('aria-describedby', 'appeal-msg-error')
    expect(screen.getByRole('alert')).toHaveTextContent('Повідомлення не може бути порожнім')
    expect(screen.queryByText('До 2000 символів')).not.toBeInTheDocument()
  })

  it('renders helperText and disabled state correctly', () => {
    render(<Textarea id="reason" label="Причина" helperText="Мінімум 10 символів" disabled />)

    const field = screen.getByLabelText('Причина')
    expect(field).toBeDisabled()
    expect(field).toHaveClass('border-ink-200', 'bg-surface-muted')
    expect(field).toHaveAttribute('aria-describedby', 'reason-helper')
  })
})
