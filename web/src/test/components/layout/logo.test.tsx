import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Logo } from '@/components'

function renderLogo(className?: string) {
  return render(
    <MemoryRouter>
      <Logo ariaLabel="Come2Kids" inkText="come2" violetText="kids" className={className} />
    </MemoryRouter>,
  )
}

describe('Logo', () => {
  it('renders a link to the home page with the aria-label from props', () => {
    renderLogo()

    const link = screen.getByRole('link', { name: 'Come2Kids' })
    expect(link).toHaveAttribute('href', '/')
  })

  it('renders the two-tone wordmark with the logo font', () => {
    renderLogo()

    expect(screen.getByRole('link', { name: 'Come2Kids' })).toHaveClass('font-logo')
    expect(screen.getByText('come2')).toHaveClass('text-ink-900')
    expect(screen.getByText('kids')).toHaveClass('text-brand')
  })

  it('applies a custom className for sizing', () => {
    renderLogo('text-[32px]')

    expect(screen.getByRole('link', { name: 'Come2Kids' })).toHaveClass('text-[32px]')
  })
})
