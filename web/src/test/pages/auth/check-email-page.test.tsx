import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

import { ToastProvider } from '@/components'
import { i18n } from '@/i18n'
import { CheckEmailPage, type CheckEmailLocationState } from '@/pages/auth/check-email-page'
import { ApiRequestError, resendConfirmation } from '@/services'

jest.mock('@/services', () => {
  const actual = jest.requireActual<typeof import('@/services')>('@/services')
  return {
    ...actual,
    resendConfirmation: jest.fn(),
  }
})

const mockedResendConfirmation = jest.mocked(resendConfirmation)

function renderCheckEmailPage(state?: CheckEmailLocationState) {
  return render(
    <ToastProvider closeLabel="Закрити">
      <MemoryRouter initialEntries={[{ pathname: '/register/check-email', state }]}>
        <Routes>
          <Route path="/register/check-email" element={<CheckEmailPage />} />
        </Routes>
      </MemoryRouter>
    </ToastProvider>,
  )
}

describe('CheckEmailPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('uk')
    mockedResendConfirmation.mockReset()
  })

  it('renders confirmation message with email, resend button, and register link', () => {
    renderCheckEmailPage({ email: 'olena@gmail.com' })

    expect(screen.getByRole('heading', { name: 'Перевірте пошту', level: 1 })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Ми надіслали лист із посиланням для підтвердження на olena@gmail.com. Посилання дійсне 24 години.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Зареєструватися знову' })).toHaveAttribute(
      'href',
      '/register',
    )
    expect(document.title).toContain('Перевірте пошту')
  })

  it('renders fallback text and hides resend button when email state is missing', () => {
    renderCheckEmailPage()

    expect(
      screen.getByText(
        'Ми надіслали лист із посиланням для підтвердження на вашу електронну пошту. Посилання дійсне 24 години.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Надіслати лист ще раз' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Зареєструватися знову' })).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('resends confirmation email, shows success toast, and starts 60s cooldown', async () => {
    const user = userEvent.setup()
    let resolveResend!: (value: { message: string }) => void
    mockedResendConfirmation.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveResend = resolve
        }),
    )

    renderCheckEmailPage({ email: 'olena@gmail.com' })

    await user.click(screen.getByRole('button', { name: 'Надіслати лист ще раз' }))

    expect(mockedResendConfirmation).toHaveBeenCalledWith('olena@gmail.com')
    const sendingButton = screen.getByRole('button', { name: 'Надсилаємо...' })
    expect(sendingButton).toBeDisabled()
    expect(sendingButton).toHaveAttribute('aria-busy', 'true')

    resolveResend({ message: 'Sent' })

    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('Лист надіслано повторно')
    expect(screen.getByRole('button', { name: 'Надіслати лист ще раз (60 с)' })).toBeDisabled()
  })

  it('re-enables resend button after the 60s cooldown', async () => {
    jest.useFakeTimers()
    try {
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
      mockedResendConfirmation.mockResolvedValueOnce({ message: 'Sent' })

      renderCheckEmailPage({ email: 'olena@gmail.com' })

      await user.click(screen.getByRole('button', { name: 'Надіслати лист ще раз' }))
      expect(
        await screen.findByRole('button', { name: 'Надіслати лист ще раз (60 с)' }),
      ).toBeDisabled()

      await act(async () => {
        jest.advanceTimersByTime(59_000)
      })

      expect(screen.getByRole('button', { name: 'Надіслати лист ще раз (1 с)' })).toBeDisabled()

      await act(async () => {
        jest.advanceTimersByTime(1_000)
      })

      expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
    } finally {
      jest.useRealTimers()
    }
  })

  it('honors initial cooldown started by registration via sentAt state', async () => {
    jest.useFakeTimers()
    try {
      const now = Date.now()
      renderCheckEmailPage({ email: 'olena@gmail.com', sentAt: now - 15_000 })

      expect(screen.getByRole('button', { name: 'Надіслати лист ще раз (45 с)' })).toBeDisabled()

      await act(async () => {
        jest.advanceTimersByTime(44_000)
      })

      expect(screen.getByRole('button', { name: 'Надіслати лист ще раз (1 с)' })).toBeDisabled()

      await act(async () => {
        jest.advanceTimersByTime(1_000)
      })

      expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
    } finally {
      jest.useRealTimers()
    }
  })

  it('shows rate-limit error toast on 429 response', async () => {
    const user = userEvent.setup()
    mockedResendConfirmation.mockRejectedValueOnce(
      new ApiRequestError(429, {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests',
      }),
    )

    renderCheckEmailPage({ email: 'olena@gmail.com' })

    await user.click(screen.getByRole('button', { name: 'Надіслати лист ще раз' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Спробуйте ще раз через кілька хвилин.')
    expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
  })

  it('shows generic error toast on network or server failure', async () => {
    const user = userEvent.setup()
    mockedResendConfirmation.mockRejectedValueOnce(new Error('Network error'))

    renderCheckEmailPage({ email: 'olena@gmail.com' })

    await user.click(screen.getByRole('button', { name: 'Надіслати лист ще раз' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Не вдалося надіслати лист. Спробуйте ще раз пізніше.')
    expect(screen.getByRole('button', { name: 'Надіслати лист ще раз' })).toBeEnabled()
  })
  it('ignores resend resolution if page unmounts while request is pending', async () => {
    const user = userEvent.setup()
    let resolveResend!: (value: { message: string }) => void
    mockedResendConfirmation.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveResend = resolve
        }),
    )

    render(
      <ToastProvider closeLabel="Закрити">
        <MemoryRouter
          initialEntries={[
            { pathname: '/register/check-email', state: { email: 'olena@gmail.com' } },
          ]}
        >
          <Routes>
            <Route path="/register/check-email" element={<CheckEmailPage />} />
            <Route path="/register" element={<h1>Register Page</h1>} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'Надіслати лист ще раз' }))
    await waitFor(() => {
      expect(mockedResendConfirmation).toHaveBeenCalledTimes(1)
    })

    await user.click(screen.getByRole('link', { name: 'Зареєструватися знову' }))
    expect(await screen.findByRole('heading', { name: 'Register Page' })).toBeInTheDocument()

    await act(async () => {
      resolveResend({ message: 'Sent' })
      await Promise.resolve()
    })

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
