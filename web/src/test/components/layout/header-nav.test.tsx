import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HeaderNav } from '@/components'

const items = [
  { label: 'Події', href: '/events' },
  { label: 'Організації', href: '/organizations' },
]

function renderNav(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <HeaderNav items={items} ariaLabel="Головна навігація" />
    </MemoryRouter>,
  )
}

describe('HeaderNav', () => {
  it('renders the navigation landmark and items from props', () => {
    renderNav()

    expect(screen.getByRole('navigation', { name: 'Головна навігація' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Події' })).toHaveAttribute('href', '/events')
    expect(screen.getByRole('link', { name: 'Організації' })).toHaveAttribute(
      'href',
      '/organizations',
    )
  })

  it('marks the active item with brand text and an accent dot', () => {
    renderNav('/events')

    const active = screen.getByRole('link', { name: 'Події' })
    const inactive = screen.getByRole('link', { name: 'Організації' })

    expect(active.className).toContain('text-brand')
    expect(active.querySelector('span')).toHaveClass('bg-accent')
    expect(inactive.className).toContain('text-ink-900')
    expect(inactive.className).toContain('hover:text-brand')
    expect(inactive.querySelector('span')).toBeNull()
  })
})
