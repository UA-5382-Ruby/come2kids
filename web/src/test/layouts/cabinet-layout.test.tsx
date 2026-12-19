import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { accountSidebarItems } from '@/components'
import { CabinetLayout } from '@/layouts'
import { accountSidebarLabels } from '@/layouts/strings'
import { useAuth } from '@/context'

jest.mock('@/context', () => ({
  useAuth: jest.fn(),
}))

function renderLayout() {
  jest.mocked(useAuth).mockReturnValue({
    user: null,
    isLoading: false,
    sessionError: null,
    login: jest.fn(),
    logout: jest.fn(),
    retrySession: jest.fn(),
  })

  return render(
    <MemoryRouter initialEntries={['/account/tickets']}>
      <CabinetLayout sidebarItems={accountSidebarItems} sidebarLabels={accountSidebarLabels}>
        <div>Контент кабінету</div>
      </CabinetLayout>
    </MemoryRouter>,
  )
}

describe('CabinetLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.mocked(useAuth).mockReset()
  })

  it('renders the header, sidebar and children', () => {
    renderLayout()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Навігація кабінету' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Контент кабінету')
  })

  it('renders the sidebar labels from the strings map', () => {
    renderLayout()

    expect(screen.getByRole('link', { name: /Профіль/ })).toHaveAttribute(
      'href',
      '/account/profile',
    )
    expect(screen.getByRole('link', { name: /Квитки/ })).toHaveAttribute('href', '/account/tickets')
  })

  it('keeps the cabinet geometry', () => {
    renderLayout()

    expect(screen.getByRole('navigation', { name: 'Навігація кабінету' })).toHaveClass('w-[282px]')
    expect(screen.getByRole('main')).toHaveClass('w-[894px]')
    expect(screen.getByRole('main').parentElement).toHaveClass('gap-6')
  })
})
