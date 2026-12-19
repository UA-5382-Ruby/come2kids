import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { Select } from '@/components'

const LOCALE_OPTIONS = [
  { value: 'uk', label: 'Українська' },
  { value: 'en', label: 'English' },
]

describe('Select', () => {
  it('renders label with options and updates selected value', async () => {
    const user = userEvent.setup()

    render(<Select label="Мова листів та інтерфейсу" defaultValue="uk" options={LOCALE_OPTIONS} />)

    const select = screen.getByLabelText('Мова листів та інтерфейсу')
    expect(select).toHaveValue('uk')
    expect(select).toHaveClass('border-ink-900')

    await user.selectOptions(select, 'en')
    expect(select).toHaveValue('en')
  })

  it('selects the placeholder option by default in uncontrolled mode', () => {
    render(
      <Select
        label="Мова"
        placeholder="Оберіть мову"
        options={[
          { value: 'uk', label: 'Українська' },
          { value: 'en', label: 'English' },
        ]}
      />,
    )

    const select = screen.getByLabelText('Мова')
    expect(select).toHaveValue('')
  })

  it('renders disabled placeholder option when placeholder is provided', () => {
    render(
      <Select
        label="Мова"
        placeholder="Оберіть мову"
        value=""
        onChange={() => {}}
        options={LOCALE_OPTIONS}
      />,
    )

    const placeholderOption = screen.getByRole('option', {
      name: 'Оберіть мову',
    })
    expect(placeholderOption).toBeDisabled()
    expect(screen.getByLabelText('Мова')).toHaveClass('text-ink-600')
  })

  it('shows error message with alert role and sets aria attributes', () => {
    render(
      <Select
        id="locale-field"
        label="Мова"
        helperText="Можна змінити пізніше"
        error="Оберіть мову"
        options={LOCALE_OPTIONS}
      />,
    )

    const select = screen.getByLabelText('Мова')
    expect(screen.getByRole('alert')).toHaveTextContent('Оберіть мову')
    expect(select).toHaveAttribute('aria-invalid', 'true')
    expect(select).toHaveAttribute('aria-describedby', 'locale-field-error')
    expect(screen.queryByText('Можна змінити пізніше')).not.toBeInTheDocument()
  })

  it('shows helperText when there is no error', () => {
    render(
      <Select
        id="locale-field"
        label="Мова"
        helperText="Можна змінити пізніше"
        options={LOCALE_OPTIONS}
      />,
    )

    const select = screen.getByLabelText('Мова')
    expect(screen.getByText('Можна змінити пізніше')).toBeInTheDocument()
    expect(select).toHaveAttribute('aria-describedby', 'locale-field-helper')
    expect(select).not.toHaveAttribute('aria-invalid')
  })

  it('applies disabled state to select and label', () => {
    render(<Select label="Мова" options={LOCALE_OPTIONS} disabled />)

    const select = screen.getByLabelText('Мова')
    expect(select).toBeDisabled()
    expect(screen.getByText('Мова')).toHaveClass('text-ink-400')
    expect(select).toHaveClass('bg-surface-muted', 'border-ink-200')
  })
  it('applies filled styles in children mode without a placeholder', () => {
    render(
      <Select label="Місто">
        <option value="kyiv">Київ</option>
        <option value="lviv">Львів</option>
      </Select>,
    )

    const select = screen.getByLabelText('Місто')
    expect(select).toHaveClass('border-ink-900', 'text-ink-900')
    expect(select).not.toHaveClass('border-ink-400', 'text-ink-600')
  })
})
