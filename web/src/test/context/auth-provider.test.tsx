import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AuthProvider, useAuth } from '@/context'
import { ApiRequestError, getMe, login as loginRequest } from '@/services'
import type { AuthUser } from '@/types'
import { i18n } from '@/i18n'

jest.mock('@/services', () => {
  const actual = jest.requireActual<typeof import('@/services')>('@/services')
  return {
    ...actual,
    login: jest.fn(),
    getMe: jest.fn(),
  }
})

const mockUser: AuthUser = {
  id: 1,
  email: 'user@example.com',
  platform_role: 'user',
}

function AuthConsumer() {
  const { user, isLoading, sessionError, login, logout, retrySession } = useAuth()

  if (isLoading) return <div>loading</div>

  return (
    <div>
      <div data-testid="user-email">{user ? user.email : 'guest'}</div>
      {sessionError && <div data-testid="session-error">{sessionError}</div>}
      <button
        type="button"
        onClick={() => {
          void login({ email: 'user@example.com', password: 'secret' }).catch(() => undefined)
        }}
      >
        login
      </button>
      <button type="button" onClick={logout}>
        logout
      </button>
      <button type="button" onClick={retrySession}>
        retry
      </button>
    </div>
  )
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    jest.mocked(loginRequest).mockReset()
    jest.mocked(getMe).mockReset()
    document.documentElement.lang = ''
    void i18n.changeLanguage('uk')
  })

  it('starts as guest without calling getMe when no token is stored', () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    expect(screen.getByTestId('user-email')).toHaveTextContent('guest')
    expect(jest.mocked(getMe)).not.toHaveBeenCalled()
  })

  it('restores the user session when a valid token is stored', async () => {
    localStorage.setItem('access_token', 'valid-token')
    jest.mocked(getMe).mockResolvedValue(mockUser)

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    expect(screen.getByText('loading')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })
    expect(jest.mocked(getMe)).toHaveBeenCalledWith(
      expect.objectContaining({ skipAuthRedirect: true, timeout: 8000 }),
    )
  })

  it('clears the stored token and falls back to guest on 401', async () => {
    localStorage.setItem('access_token', 'expired-token')
    jest
      .mocked(getMe)
      .mockRejectedValue(
        new ApiRequestError(401, { code: 'UNAUTHORIZED', message: 'Token expired' }),
      )

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('guest')
    })
    expect(localStorage.getItem('access_token')).toBeNull()
    expect(screen.queryByTestId('session-error')).not.toBeInTheDocument()
  })

  it('keeps the token and recovers via retrySession on a transient failure', async () => {
    localStorage.setItem('access_token', 'valid-token')
    jest
      .mocked(getMe)
      .mockRejectedValueOnce(
        new ApiRequestError(503, { code: 'UNKNOWN', message: 'Service Unavailable' }),
      )
      .mockResolvedValueOnce(mockUser)

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('session-error')).toBeInTheDocument()
    })
    expect(screen.getByTestId('user-email')).toHaveTextContent('guest')
    expect(localStorage.getItem('access_token')).toBe('valid-token')

    fireEvent.click(screen.getByRole('button', { name: 'retry' }))

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })
    expect(screen.queryByTestId('session-error')).not.toBeInTheDocument()
  })

  it('ignores a stale 401 rejection after unmount', async () => {
    localStorage.setItem('access_token', 'active-token')
    let rejectPending!: (reason?: unknown) => void
    jest.mocked(getMe).mockImplementation(
      () =>
        new Promise<AuthUser>((_resolve, reject) => {
          rejectPending = reject
        }),
    )

    const { unmount } = render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    unmount()
    rejectPending(new ApiRequestError(401, { code: 'UNAUTHORIZED', message: 'Expired' }))
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(localStorage.getItem('access_token')).toBe('active-token')
  })

  it('saves token and loads profile on login, then clears both on logout', async () => {
    jest.mocked(loginRequest).mockResolvedValue({
      access_token: 'fresh-token',
      token_type: 'Bearer',
      expires_in: 900,
    })
    jest.mocked(getMe).mockResolvedValue(mockUser)

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'login' }))

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })
    expect(localStorage.getItem('access_token')).toBe('fresh-token')

    fireEvent.click(screen.getByRole('button', { name: 'logout' }))

    expect(screen.getByTestId('user-email')).toHaveTextContent('guest')
    expect(localStorage.getItem('access_token')).toBeNull()
  })

  it('keeps the token when getMe fails with a transient error after login', async () => {
    jest.mocked(loginRequest).mockResolvedValue({
      access_token: 'fresh-token',
      token_type: 'Bearer',
      expires_in: 900,
    })
    jest
      .mocked(getMe)
      .mockRejectedValue(
        new ApiRequestError(503, { code: 'UNKNOWN', message: 'Service Unavailable' }),
      )

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'login' }))

    await waitFor(() => {
      expect(screen.getByTestId('session-error')).toBeInTheDocument()
    })
    expect(localStorage.getItem('access_token')).toBe('fresh-token')
  })

  it('forgets the active organization on logout', async () => {
    localStorage.setItem('access_token', 'valid-token')
    localStorage.setItem('active_organization_id', '7')
    jest.mocked(getMe).mockResolvedValue(mockUser)

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )
    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })

    fireEvent.click(screen.getByRole('button', { name: 'logout' }))

    expect(localStorage.getItem('active_organization_id')).toBeNull()
  })

  it('does not carry the active organization into a new login', async () => {
    localStorage.setItem('active_organization_id', '7')
    jest.mocked(loginRequest).mockResolvedValue({
      access_token: 'fresh-token',
      token_type: 'Bearer',
      expires_in: 900,
    })
    jest.mocked(getMe).mockResolvedValue(mockUser)

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'login' }))

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })
    expect(localStorage.getItem('active_organization_id')).toBeNull()
  })

  it('forgets the active organization when the stored session has expired', async () => {
    localStorage.setItem('access_token', 'expired-token')
    localStorage.setItem('active_organization_id', '7')
    jest
      .mocked(getMe)
      .mockRejectedValue(
        new ApiRequestError(401, { code: 'UNAUTHORIZED', message: 'Token expired' }),
      )

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('guest')
    })
    expect(localStorage.getItem('active_organization_id')).toBeNull()
  })

  it('syncs preferred_locale from profile on session restore', async () => {
    localStorage.setItem('access_token', 'valid-token')
    localStorage.setItem('locale', 'uk')
    jest.mocked(getMe).mockResolvedValue({ ...mockUser, preferred_locale: 'en' })

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })

    expect(localStorage.getItem('locale')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(i18n.resolvedLanguage ?? i18n.language).toBe('en')
  })

  it('syncs preferred_locale from profile on login', async () => {
    localStorage.setItem('locale', 'uk')
    jest.mocked(loginRequest).mockResolvedValue({
      access_token: 'fresh-token',
      token_type: 'Bearer',
      expires_in: 900,
    })
    jest.mocked(getMe).mockResolvedValue({ ...mockUser, preferred_locale: 'en' })

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'login' }))

    await waitFor(() => {
      expect(screen.getByTestId('user-email')).toHaveTextContent('user@example.com')
    })

    expect(localStorage.getItem('locale')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(i18n.resolvedLanguage ?? i18n.language).toBe('en')
  })
})
