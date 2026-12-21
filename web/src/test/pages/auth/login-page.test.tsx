import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

import { AuthContext, type AuthContextValue } from '@/context/auth-context'
import { i18n } from '@/i18n'
import { LoginPage } from '@/pages/auth/login-page'
import { ApiRequestError, resendConfirmation } from '@/services'
import type { AuthUser } from '@/types'

jest.mock('@/services', () => {
  const actual = jest.requireActual<typeof import('@/services')>('@/services')
  return {
    ...actual,
    resendConfirmation: jest.fn(),
  }
})

const mockedResendConfirmation = jest.mocked(resendConfirmation)

const sampleUser: AuthUser = {
  id: 1,
  email: 'olena@gmail.com',
  platform_role: 'user',
}

function BlockedRouteSpy() {
  const location = useLocation()
  return (
    <div>
      <h1>Blocked Page</h1>
      <pre data-testid="blocked-state">{JSON.stringify(location.state)}</pre>
    </div>
  )
}

function renderLoginPage(loginMock: jest.Mock = jest.fn()) {
  const authValue: AuthContextValue = {
    user: null,
    isLoading: false,
    sessionError: null,
    login: loginMock,
    logout: jest.fn(),
    retrySession: jest.fn(),
  }

  return {
    loginMock,
    ...render(
      <AuthContext.Provider value={authValue}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/blocked" element={<BlockedRouteSpy />} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    ),
  }
}

describe('LoginPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('uk')
    mockedResendConfirmation.mockReset()
  })

  it('renders login form, links, and sets document title', () => {
    renderLoginPage()

    expect(screen.getByRole('heading', { name: 'Вхід', level: 1 })).toBeInTheDocument()
    expect(screen.getByText('Раді бачити вас знову!')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Пароль')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'username')
    expect(screen.getByLabelText('Пароль')).not.toHaveAttribute('placeholder')
    expect(screen.getByRole('button', { name: 'Показати пароль' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Забули пароль?' })).toHaveAttribute(
      'href',
      '/forgot-password',
    )
    expect(screen.getByRole('link', { name: 'Зареєструватися' })).toHaveAttribute(
      'href',
      '/register',
    )
    expect(screen.getByRole('button', { name: 'Увійти' })).toBeInTheDocument()
    expect(document.title).toContain('Вхід')
  })

  it('re-translates 401 field hints when locale changes', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      }),
    )

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByText('Перевірте email')).toBeInTheDocument()
    expect(screen.getByText('Перевірте пароль')).toBeInTheDocument()

    await act(async () => {
      await i18n.changeLanguage('en')
      expect(screen.getByRole('button', { name: 'Show password' })).toBeInTheDocument()
    })

    expect(screen.getByText('Invalid email or password')).toBeInTheDocument()
    expect(screen.getByText('Check your email')).toBeInTheDocument()
    expect(screen.getByText('Check your password')).toBeInTheDocument()
  })

  it('validates required fields and email format before submitting', async () => {
    const user = userEvent.setup()
    const { loginMock } = renderLoginPage()

    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findAllByText('Це поле обовʼязкове')).toHaveLength(2)
    expect(loginMock).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Пароль'), 'secret')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByText('Введіть коректну електронну пошту')).toBeInTheDocument()
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('submits credentials and shows loading state while request is pending', async () => {
    const user = userEvent.setup()
    let resolveLogin!: (value: AuthUser) => void
    const loginMock = jest.fn(
      () =>
        new Promise<AuthUser>((resolve) => {
          resolveLogin = resolve
        }),
    )

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'olena@gmail.com',
        password: 'password123',
      })
    })

    const submitButton = screen.getByRole('button', { name: 'Увійти' })
    expect(submitButton).toBeDisabled()
    expect(submitButton).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('readonly')

    resolveLogin(sampleUser)
    await waitFor(() => {
      expect(submitButton).not.toBeDisabled()
    })
  })

  it('shows invalid credentials alert and field hints on 401', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(401, {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password',
      }),
    )

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'wrong-pass')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByText('Невірний email або пароль')).toBeInTheDocument()
    expect(screen.getByText('Перевірте дані й спробуйте ще раз.')).toBeInTheDocument()
    expect(screen.getByText('Перевірте email')).toBeInTheDocument()
    expect(screen.getByText('Перевірте пароль')).toBeInTheDocument()
    expect(screen.queryByText('Раді бачити вас знову!')).not.toBeInTheDocument()
  })

  it('shows email confirmation banner on 403 EMAIL_NOT_CONFIRMED and resends email', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(403, {
        code: 'EMAIL_NOT_CONFIRMED',
        message: 'Please confirm your email first',
      }),
    )
    mockedResendConfirmation.mockResolvedValue({ message: 'Sent' })

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByText('Підтвердіть email')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ваш email olena@gmail.com ще не підтверджено. Перейдіть за посиланням у надісланому листі або надішліть новий.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Надіслати лист ще раз' }))

    expect(mockedResendConfirmation).toHaveBeenCalledWith('olena@gmail.com')
    const status = await screen.findByText(
      'Якщо цей акаунт усе ще потребує підтвердження, ми надіслали новий лист на olena@gmail.com. Це може зайняти кілька хвилин.',
    )
    expect(status).toHaveAttribute('role', 'status')
    expect(screen.getByRole('button', { name: 'Надіслати повторно через 60 с' })).toBeDisabled()
  })

  it('shows error feedback when resending confirmation fails', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(403, {
        code: 'EMAIL_NOT_CONFIRMED',
        message: 'Please confirm your email first',
      }),
    )
    mockedResendConfirmation.mockRejectedValue(
      new ApiRequestError(429, {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests',
      }),
    )

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    await user.click(await screen.findByRole('button', { name: 'Надіслати лист ще раз' }))

    expect(await screen.findByText('Спробуйте ще раз через кілька хвилин.')).toBeInTheDocument()
  })

  it('navigates to /blocked with appeal token state on 403 USER_BLOCKED', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(403, {
        code: 'USER_BLOCKED',
        message: 'Account blocked',
        details: [{ field: 'block_reason', message: 'Spam activity' }],
        appeal_token: 'appeal-jwt',
        appeal_token_expires_in: 1800,
      }),
    )

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByRole('heading', { name: 'Blocked Page' })).toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('blocked-state').textContent ?? '{}')).toEqual({
      appealToken: 'appeal-jwt',
      appealTokenExpiresIn: 1800,
      blockReason: 'Spam activity',
    })
  })

  it('shows rate-limit alert on 429 TOO_MANY_REQUESTS', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(429, {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many attempts',
      }),
    )

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByText('Забагато спроб входу')).toBeInTheDocument()
    expect(screen.getByText('Спробуйте ще раз через кілька хвилин.')).toBeInTheDocument()
  })

  it('shows generic error alert on server or network failure', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(new Error('Network Error'))

    renderLoginPage(loginMock)

    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Увійти' }))

    expect(await screen.findByText('Не вдалося увійти')).toBeInTheDocument()
    expect(screen.getByText('Помилка сервера. Спробуйте ще раз пізніше.')).toBeInTheDocument()
  })

  it('ignores stale resend confirmation result after a new login attempt', async () => {
    const user = userEvent.setup()
    const loginMock = jest.fn().mockRejectedValue(
      new ApiRequestError(403, {
        code: 'EMAIL_NOT_CONFIRMED',
        message: 'Please confirm your email first',
      }),
    )

    let resolveResend!: (value: { message: string }) => void
    mockedResendConfirmation.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveResend = resolve
        }),
    )

    renderLoginPage(loginMock)

    const emailInput = screen.getByLabelText('Email')
    const passwordInput = screen.getByLabelText('Пароль')
    const submitButton = screen.getByRole('button', { name: 'Увійти' })

    await user.type(emailInput, 'first@example.com')
    await user.type(passwordInput, 'password123')
    await user.click(submitButton)

    await user.click(await screen.findByRole('button', { name: 'Надіслати лист ще раз' }))
    expect(mockedResendConfirmation).toHaveBeenCalledWith('first@example.com')

    await user.clear(emailInput)
    await user.type(emailInput, 'second@example.com')
    await user.click(submitButton)

    expect(
      await screen.findByText(
        'Ваш email second@example.com ще не підтверджено. Перейдіть за посиланням у надісланому листі або надішліть новий.',
      ),
    ).toBeInTheDocument()

    await act(async () => {
      resolveResend({ message: 'Sent' })
      await Promise.resolve()
    })

    expect(screen.queryByText(/ми надіслали новий лист/i)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
  })

  it('re-enables resend button after the 60s cooldown', async () => {
    jest.useFakeTimers()
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
      const loginMock = jest.fn().mockRejectedValue(
        new ApiRequestError(403, {
          code: 'EMAIL_NOT_CONFIRMED',
          message: 'Please confirm your email first',
        }),
      )
      mockedResendConfirmation.mockResolvedValue({ message: 'Sent' })

      renderLoginPage(loginMock)

      await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
      await user.type(screen.getByLabelText('Пароль'), 'password123')
      await user.click(screen.getByRole('button', { name: 'Увійти' }))

      await user.click(await screen.findByRole('button', { name: 'Надіслати лист ще раз' }))
      expect(
        await screen.findByRole('button', { name: 'Надіслати повторно через 60 с' }),
      ).toBeDisabled()

      await act(async () => {
        jest.advanceTimersByTime(60_000)
      })

      expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
    } finally {
      jest.useRealTimers()
    }
  })
})
