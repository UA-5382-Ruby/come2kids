import { fireEvent, render, screen } from '@testing-library/react'
import { QuantityStepper } from '@/components'

describe('QuantityStepper', () => {
  it('increments and decrements within bounds', () => {
    const handleChange = jest.fn()
    render(<QuantityStepper value={2} min={1} max={10} onChange={handleChange} />)

    expect(screen.getByText('2')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Збільшити кількість' }))
    expect(handleChange).toHaveBeenCalledWith(3)

    fireEvent.click(screen.getByRole('button', { name: 'Зменшити кількість' }))
    expect(handleChange).toHaveBeenCalledWith(1)
  })

  it('disables minus button at min and plus button at max', () => {
    const { rerender } = render(<QuantityStepper value={1} min={1} max={10} onChange={() => {}} />)

    expect(screen.getByRole('button', { name: 'Зменшити кількість' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Збільшити кількість' })).not.toBeDisabled()

    rerender(<QuantityStepper value={10} min={1} max={10} onChange={() => {}} />)

    expect(screen.getByRole('button', { name: 'Зменшити кількість' })).not.toBeDisabled()
    expect(screen.getByRole('button', { name: 'Збільшити кількість' })).toBeDisabled()
  })

  it('disables both buttons and mutes value when disabled', () => {
    render(<QuantityStepper value={2} min={1} max={10} disabled onChange={() => {}} />)

    expect(screen.getByRole('button', { name: 'Зменшити кількість' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Збільшити кількість' })).toBeDisabled()
    expect(screen.getByText('2')).toHaveClass('text-ink-400')
  })
})
