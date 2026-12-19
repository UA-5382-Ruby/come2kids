import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Ticket } from 'lucide-react'
import { Sidebar } from '@/components'

const items = [
  { key: 'tickets', href: '/account/tickets', icon: Ticket, count: 3 },
  { key: 'orders', href: '/account/orders', icon: Ticket },
]

const labels: Record<string, string> = { tickets: 'Квитки', orders: 'Замовлення' }

function renderSidebar(
  initialPath = '/account/tickets',
  nextLabels: Record<string, string> = labels,
) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Sidebar items={items} labels={nextLabels} ariaLabel="Навігація кабінету" />
    </MemoryRouter>,
  )
}

describe('Sidebar', () => {
  it('renders the navigation landmark with the fixed width', () => {
    renderSidebar()

    const nav = screen.getByRole('navigation', { name: 'Навігація кабінету' })
    expect(nav).toHaveClass('w-[282px]')
  })

  it('renders labels from the props map', () => {
    renderSidebar()

    expect(screen.getByRole('link', { name: /Квитки/ })).toHaveAttribute('href', '/account/tickets')
    expect(screen.getByRole('link', { name: /Замовлення/ })).toHaveAttribute(
      'href',
      '/account/orders',
    )
  })

  it('falls back to the item key when a label is missing', () => {
    renderSidebar('/account/tickets', {})

    expect(screen.getByRole('link', { name: /tickets/ })).toBeInTheDocument()
  })

  it('renders the count badge for items with a count', () => {
    renderSidebar()

    expect(screen.getByText('3')).toHaveClass('bg-brand-subtle', 'text-brand')
    expect(screen.queryByText('0')).not.toBeInTheDocument()
  })
})
