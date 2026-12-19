import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { HeaderActions } from '@/components'
import { useAuth } from '@/context'
import type { AuthUser } from '@/types'

jest.mock('@/context', () => ({
  useAuth: jest.fn(),
}))

const actionsProps = {
  loginLabel: 'Увійти',
  loginHref: '/login',
  registerLabel: 'Реєстрація',
  registerHref: '/register',
  moderatorBadgeLabel: '• Модератор',
  organizationLabel: 'Моя організація',
  organizationHref: '/organizations/my',
  profileLabel: 'Профіль',
  profileHref: '/profile',
  ticketsLabel: 'Мої квитки',
  ticketsHref: '/tickets',
  logoutLabel: 'Вийти',
}

const baseUser: AuthUser = {
  id: 1,
  email: 'olena@example.com',
  platform_role: 'user',
  first_name: 'Олена',
  last_name: 'Шевченко',
}

const logout = jest.fn()

function mockAuth(user: AuthUser | null) {
  jest.mocked(useAuth).mockReturnValue({
    user,
    isLoading: false,
    sessionError: null,
    login: jest.fn(),
    logout,
    retrySession: jest.fn(),
  })
}

function renderActions() {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route path="/" element={<div>Головна сторінка</div>} />
        <Route path="*" element={<HeaderActions {...actionsProps} />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('HeaderActions', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.mocked(useAuth).mockReset()
  })

  it('shows login and registration links for guests', () => {
    mockAuth(null)
    renderActions()

    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login')
    expect(screen.getByRole('link', { name: 'Реєстрація' })).toHaveAttribute('href', '/register')
    expect(screen.queryByRole('button', { name: /Олена/ })).not.toBeInTheDocument()
  })

  it('shows the user chip with initials for authenticated users', () => {
    mockAuth(baseUser)
    renderActions()

    expect(screen.getByText('ОШ')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Олена/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Увійти' })).not.toBeInTheDocument()
  })

  it('shows the organization link for organizers', () => {
    mockAuth({ ...baseUser, id: 2, platform_role: 'organizer' })
    renderActions()

    expect(screen.getByRole('link', { name: 'Моя організація' })).toHaveAttribute(
      'href',
      '/organizations/my',
    )
  })

  it('shows the moderator badge instead of the organization link', () => {
    mockAuth({ ...baseUser, id: 3, platform_role: 'moderator' })
    renderActions()

    expect(screen.getByText('• Модератор')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Моя організація' })).not.toBeInTheDocument()
  })

  it('logs out and navigates home from the menu', () => {
    mockAuth(baseUser)
    renderActions()

    fireEvent.click(screen.getByRole('button', { name: /Олена/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Вийти' }))

    expect(logout).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Головна сторінка')).toBeInTheDocument()
  })

  it('falls back to the email initial when names are missing', () => {
    mockAuth({ id: 4, email: 'ivan@example.com', platform_role: 'user' })
    renderActions()

    expect(screen.getByText('I')).toBeInTheDocument()
    expect(screen.getByText('ivan@example.com')).toBeInTheDocument()
  })
})
