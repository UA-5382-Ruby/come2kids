import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Ticket } from 'lucide-react'
import { SidebarItem } from '@/components'

const item = { key: 'tickets', href: '/account/tickets', icon: Ticket, count: 2 }

function renderItem(initialPath = '/account/tickets') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <SidebarItem item={item} label="Квитки" />
    </MemoryRouter>,
  )
}

describe('SidebarItem', () => {
  it('renders the label, icon and count badge', () => {
    renderItem()

    const link = screen.getByRole('link', { name: /Квитки/ })
    expect(link.querySelector('svg')).toBeInTheDocument()
    expect(screen.getByText('2')).toHaveClass('bg-brand-subtle', 'text-brand')
  })

  it('shows the active state with a brand stripe on the left', () => {
    renderItem()

    const link = screen.getByRole('link', { name: /Квитки/ })
    expect(link).toHaveClass('bg-brand-subtle', 'text-brand')
    expect(link).toHaveAttribute('aria-current', 'page')
    expect(link.querySelector('span')).toHaveClass('bg-brand')
  })

  it('shows the default and hover states when inactive', () => {
    renderItem('/account/orders')

    const link = screen.getByRole('link', { name: /Квитки/ })
    expect(link).toHaveClass('text-ink-900', 'hover:bg-surface-subtle', 'hover:text-brand')
    expect(link).not.toHaveAttribute('aria-current')
    expect(link.querySelector('span.bg-brand')).toBeNull()
  })
})
