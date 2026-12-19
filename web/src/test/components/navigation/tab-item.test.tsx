import { fireEvent, render, screen } from '@testing-library/react'
import { TabItem } from '@/components'

describe('TabItem', () => {
  it('renders an active tab with the brand underline', () => {
    render(<TabItem label="Активні" active onSelect={jest.fn()} />)

    const tab = screen.getByRole('tab', { name: 'Активні' })
    expect(tab).toHaveAttribute('aria-selected', 'true')
    expect(tab).toHaveAttribute('tabindex', '0')
    expect(tab).toHaveClass('text-brand')
    expect(tab.querySelector('span')).toHaveClass('bg-brand')
  })

  it('renders an inactive tab with default and hover states', () => {
    render(<TabItem label="Архів" active={false} onSelect={jest.fn()} />)

    const tab = screen.getByRole('tab', { name: 'Архів' })
    expect(tab).toHaveAttribute('aria-selected', 'false')
    expect(tab).toHaveAttribute('tabindex', '-1')
    expect(tab).toHaveClass('text-ink-900', 'hover:text-brand')
    expect(tab.querySelector('span')).toBeNull()
  })

  it('calls onSelect when clicked', () => {
    const handleSelect = jest.fn()
    render(<TabItem label="Архів" active={false} onSelect={handleSelect} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Архів' }))

    expect(handleSelect).toHaveBeenCalledTimes(1)
  })
})
