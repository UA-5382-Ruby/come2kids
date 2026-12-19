import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { PublicLayout } from '@/layouts'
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
    <MemoryRouter>
      <PublicLayout>
        <div>Контент сторінки</div>
      </PublicLayout>
    </MemoryRouter>,
  )
}

describe('PublicLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.mocked(useAuth).mockReset()
  })

  it('renders the header, children and footer', () => {
    renderLayout()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Контент сторінки')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('constrains the main area to the content width', () => {
    renderLayout()

    expect(screen.getByRole('main')).toHaveClass('max-w-content')
  })

  it('passes the temporary strings to the header and footer', () => {
    renderLayout()

    const header = within(screen.getByRole('banner'))
    expect(header.getByRole('link', { name: 'Події' })).toHaveAttribute('href', '/events')
    expect(header.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login')
    expect(
      screen.getByText(`© ${new Date().getFullYear()} Come2Kids. Усі права захищено.`),
    ).toBeInTheDocument()
  })
})
