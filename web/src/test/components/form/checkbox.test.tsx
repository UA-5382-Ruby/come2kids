import { fireEvent, render, screen } from '@testing-library/react'
import { Checkbox } from '@/components'

describe('Checkbox', () => {
  it('renders label and toggles checked state on click', () => {
    render(<Checkbox label="Я погоджуюся з умовами" />)

    const checkbox = screen.getByRole('checkbox', { name: 'Я погоджуюся з умовами' })
    expect(checkbox).not.toBeChecked()

    fireEvent.click(checkbox)
    expect(checkbox).toBeChecked()
  })

  it('shows error message and sets aria-invalid', () => {
    render(<Checkbox id="terms" label="Умови" error="Обовʼязково погодитися" />)

    const checkbox = screen.getByRole('checkbox', { name: 'Умови' })
    expect(checkbox).toHaveAttribute('aria-invalid', 'true')
    expect(checkbox).toHaveAttribute('aria-describedby', 'terms-error')
    expect(screen.getByRole('alert')).toHaveTextContent('Обовʼязково погодитися')
  })

  it('respects disabled state', () => {
    render(<Checkbox label="Умови" defaultChecked disabled />)

    const checkbox = screen.getByRole('checkbox', { name: 'Умови' })
    expect(checkbox).toBeDisabled()
    expect(checkbox).toBeChecked()
  })
})
