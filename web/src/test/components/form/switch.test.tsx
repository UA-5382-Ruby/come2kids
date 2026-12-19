import { fireEvent, render, screen } from '@testing-library/react'
import { Switch } from '@/components'

describe('Switch', () => {
  it('renders switch role with label and toggles on click', () => {
    render(<Switch label="Сповіщення про нові події" />)

    const toggle = screen.getByRole('switch', { name: 'Сповіщення про нові події' })
    expect(toggle).not.toBeChecked()

    fireEvent.click(toggle)
    expect(toggle).toBeChecked()
  })

  it('calls onChange in controlled mode', () => {
    const handleChange = jest.fn()
    render(<Switch label="Сповіщення" checked onChange={handleChange} />)

    const toggle = screen.getByRole('switch', { name: 'Сповіщення' })
    expect(toggle).toBeChecked()

    fireEvent.click(toggle)
    expect(handleChange).toHaveBeenCalledTimes(1)
  })

  it('shows error message and respects disabled state', () => {
    render(<Switch id="notify" label="Сповіщення" error="Недоступно" disabled />)

    const toggle = screen.getByRole('switch', { name: 'Сповіщення' })
    expect(toggle).toBeDisabled()
    expect(toggle).toHaveAttribute('aria-invalid', 'true')
    expect(toggle).toHaveAttribute('aria-describedby', 'notify-error')
    expect(screen.getByRole('alert')).toHaveTextContent('Недоступно')
  })
})
