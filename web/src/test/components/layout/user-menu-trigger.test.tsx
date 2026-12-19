import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { UserMenuTrigger } from '@/components'
import type { UserMenuItem } from '@/components'

const onSelectLogout = jest.fn()

const items: UserMenuItem[] = [
  { key: 'profile', label: 'Профіль', href: '/profile' },
  { key: 'tickets', label: 'Мої квитки', href: '/tickets' },
  { key: 'logout', label: 'Вийти', onSelect: onSelectLogout },
]

function renderTrigger() {
  return render(
    <MemoryRouter>
      <UserMenuTrigger name="Олена" initials="ОШ" items={items} />
    </MemoryRouter>,
  )
}

describe('UserMenuTrigger', () => {
  it('renders the chip with initials, name and collapsed state', () => {
    renderTrigger()

    const chip = screen.getByRole('button', { name: /Олена/ })
    expect(screen.getByText('ОШ')).toBeInTheDocument()
    expect(chip).toHaveAttribute('aria-expanded', 'false')
    expect(chip).toHaveAttribute('aria-haspopup', 'menu')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('opens the menu with the items from props', () => {
    renderTrigger()

    fireEvent.click(screen.getByRole('button', { name: /Олена/ }))

    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Профіль' })).toHaveAttribute('href', '/profile')
    expect(screen.getByRole('menuitem', { name: 'Мої квитки' })).toHaveAttribute('href', '/tickets')
    expect(screen.getByRole('menuitem', { name: 'Вийти' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Олена/ })).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes on Escape and returns focus to the chip', () => {
    renderTrigger()
    const chip = screen.getByRole('button', { name: /Олена/ })
    fireEvent.click(chip)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(chip).toHaveFocus()
    expect(chip).toHaveAttribute('aria-expanded', 'false')
  })

  it('closes on outside click', () => {
    renderTrigger()
    fireEvent.click(screen.getByRole('button', { name: /Олена/ }))

    fireEvent.mouseDown(document.body)

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('calls onSelect and closes the menu for action items', () => {
    renderTrigger()
    fireEvent.click(screen.getByRole('button', { name: /Олена/ }))

    fireEvent.click(screen.getByRole('menuitem', { name: 'Вийти' }))

    expect(onSelectLogout).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('closes the menu when a link item is clicked', () => {
    renderTrigger()
    fireEvent.click(screen.getByRole('button', { name: /Олена/ }))

    fireEvent.click(screen.getByRole('menuitem', { name: 'Профіль' }))

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('shows the open state on the chip', () => {
    renderTrigger()
    const chip = screen.getByRole('button', { name: /Олена/ })
    expect(chip).toHaveClass('border-ink-200')

    fireEvent.click(chip)

    expect(screen.getByRole('button', { name: /Олена/ })).toHaveClass('border-brand')
  })
})
