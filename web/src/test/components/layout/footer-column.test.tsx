import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FooterColumn } from '@/components'

const links = [
  { label: 'Події', href: '/events' },
  { label: 'Організації', href: '/organizations' },
]

function renderColumn() {
  return render(
    <MemoryRouter>
      <FooterColumn title="Платформа" links={links} />
    </MemoryRouter>,
  )
}

describe('FooterColumn', () => {
  it('renders the title and links from props', () => {
    renderColumn()

    expect(screen.getByText('Платформа')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Події' })).toHaveAttribute('href', '/events')
    expect(screen.getByRole('link', { name: 'Організації' })).toHaveAttribute(
      'href',
      '/organizations',
    )
  })

  it('styles links with brand color and hover state', () => {
    renderColumn()

    const link = screen.getByRole('link', { name: 'Події' })
    expect(link).toHaveClass('text-brand', 'hover:text-brand-hover')
  })
})
