import { render, screen } from '@testing-library/react'
import { OrderRow } from '@/components'

const baseProps = {
  status: 'Оплачено',
  sum: '1 200 грн',
  count: 3,
  title: 'Замовлення №123',
}

describe('OrderRow', () => {
  it('renders the title, status, count and sum from props', () => {
    render(<OrderRow {...baseProps} />)

    expect(screen.getByText('Замовлення №123')).toBeInTheDocument()
    expect(screen.getByText('Оплачено')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('1 200 грн')).toBeInTheDocument()
  })

  it('exposes the default and hover states', () => {
    const { container } = render(<OrderRow {...baseProps} />)

    const row = container.firstElementChild
    expect(row).toHaveClass('border-ink-200', 'hover:bg-surface-subtle')
  })

  it('renders the status as a badge', () => {
    render(<OrderRow {...baseProps} />)

    expect(screen.getByText('Оплачено')).toHaveClass('bg-brand-subtle', 'text-brand')
  })
})
