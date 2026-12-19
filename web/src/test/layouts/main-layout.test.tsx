import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MainLayout } from '@/layouts'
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
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<div>Головна сторінка</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('MainLayout', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.mocked(useAuth).mockReset()
  })

  it('wraps the outlet into the public layout shell', () => {
    renderLayout()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('main')).toHaveTextContent('Головна сторінка')
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })
})
