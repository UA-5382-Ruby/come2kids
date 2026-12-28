import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'

import { i18n } from '@/i18n'
import { RegisterPage } from '@/pages/auth/register-page'
import { ApiRequestError, register } from '@/services'
import type { RegisterResponse } from '@/types'

jest.mock('@/services', () => {
  const actual = jest.requireActual<typeof import('@/services')>('@/services')
  return {
    ...actual,
    register: jest.fn(),
  }
})

const mockedRegister = jest.mocked(register)

const sampleRegisterResponse: RegisterResponse = {
  message: 'Registered',
  user: {
    id: 1,
    email: 'olena@gmail.com',
    first_name: 'Олена',
    last_name: 'Коваль',
    preferred_locale: 'uk',
  },
}

function CheckEmailRouteSpy() {
  const location = useLocation()
  return (
    <div>
      <h1>Check Email Spy</h1>
      <pre data-testid="check-email-state">{JSON.stringify(location.state)}</pre>
    </div>
  )
}

function renderRegisterPage() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/check-email" element={<CheckEmailRouteSpy />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('RegisterPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await i18n.changeLanguage('uk')
    mockedRegister.mockReset()
  })

  it('renders registration form, links, and sets document title', () => {
    renderRegisterPage()

    expect(screen.getByRole('heading', { name: 'Реєстрація', level: 1 })).toBeInTheDocument()
    expect(
      screen.getByText('Створіть акаунт, щоб купувати квитки й стежити за подіями.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Імʼя')).toHaveAttribute('autocomplete', 'given-name')
    expect(screen.getByLabelText('Прізвище')).toHaveAttribute('autocomplete', 'family-name')
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocomplete', 'email')
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('autocomplete', 'new-password')
    expect(screen.getByLabelText('Повторіть пароль')).toHaveAttribute(
      'autocomplete',
      'new-password',
    )
    expect(screen.getAllByRole('button', { name: 'Показати пароль' })).toHaveLength(2)
    expect(screen.getByLabelText('Мова листів та інтерфейсу')).toHaveValue('uk')
    expect(screen.getByRole('button', { name: 'Створити акаунт' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute('href', '/login')
    expect(document.title).toContain('Реєстрація')
  })

  it('validates required fields, email format, password complexity, and confirmation match', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    expect(await screen.findAllByText('Це поле обовʼязкове')).toHaveLength(5)
    expect(mockedRegister).not.toHaveBeenCalled()

    await user.type(screen.getByLabelText('Імʼя'), 'Олена')
    await user.type(screen.getByLabelText('Прізвище'), 'Коваль')
    await user.type(screen.getByLabelText('Email'), 'invalid-email')
    await user.type(screen.getByLabelText('Пароль'), 'short')
    await user.type(screen.getByLabelText('Повторіть пароль'), 'different')
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    expect(await screen.findByText('Введіть коректну електронну пошту')).toBeInTheDocument()
    expect(screen.getByText('Пароль має містити щонайменше 8 символів')).toBeInTheDocument()
    expect(screen.getByText('Паролі не збігаються')).toBeInTheDocument()
    expect(mockedRegister).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.clear(screen.getByLabelText('Пароль'))
    await user.type(screen.getByLabelText('Пароль'), 'onlyletters')
    await user.clear(screen.getByLabelText('Повторіть пароль'))
    await user.type(screen.getByLabelText('Повторіть пароль'), 'onlyletters')
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    expect(await screen.findByText(/латинську літеру та цифру/i)).toBeInTheDocument()
    expect(mockedRegister).not.toHaveBeenCalled()
  })

  it('submits payload, shows loading state, and navigates to check-email on success', async () => {
    const user = userEvent.setup()
    let resolveRegister!: (value: RegisterResponse) => void
    mockedRegister.mockImplementationOnce(
      () =>
        new Promise<RegisterResponse>((resolve) => {
          resolveRegister = resolve
        }),
    )

    renderRegisterPage()

    await user.type(screen.getByLabelText('Імʼя'), 'Олена')
    await user.type(screen.getByLabelText('Прізвище'), 'Коваль')
    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'Password1')
    await user.type(screen.getByLabelText('Повторіть пароль'), 'Password1')
    await user.selectOptions(screen.getByLabelText('Мова листів та інтерфейсу'), 'en')
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    await waitFor(() => {
      expect(mockedRegister).toHaveBeenCalledWith({
        first_name: 'Олена',
        last_name: 'Коваль',
        email: 'olena@gmail.com',
        password: 'Password1',
        password_confirmation: 'Password1',
        preferred_locale: 'en',
      })
    })

    const submitButton = screen.getByRole('button', { name: 'Створити акаунт' })
    expect(submitButton).toBeDisabled()
    expect(submitButton).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByLabelText('Імʼя')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly')
    expect(screen.getByLabelText('Мова листів та інтерфейсу')).toBeDisabled()

    resolveRegister(sampleRegisterResponse)

    expect(await screen.findByRole('heading', { name: 'Check Email Spy' })).toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('check-email-state').textContent ?? '{}')).toEqual({
      email: 'olena@gmail.com',
      sentAt: expect.any(Number),
    })
  })

  it('maps 422 field errors to inputs without showing generic alert', async () => {
    const user = userEvent.setup()
    mockedRegister.mockRejectedValueOnce(
      new ApiRequestError(422, {
        code: 'VALIDATION_FAILED',
        message: 'Validation failed',
        details: [{ field: 'email', message: 'Цей email уже зареєстровано' }],
      }),
    )

    renderRegisterPage()

    await user.type(screen.getByLabelText('Імʼя'), 'Олена')
    await user.type(screen.getByLabelText('Прізвище'), 'Коваль')
    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'Password1')
    await user.type(screen.getByLabelText('Повторіть пароль'), 'Password1')
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    expect(await screen.findByText('Цей email уже зареєстровано')).toBeInTheDocument()
    expect(screen.queryByText('Не вдалося створити акаунт')).not.toBeInTheDocument()
  })

  it('shows rate-limit alert on 429 TOO_MANY_REQUESTS', async () => {
    const user = userEvent.setup()
    mockedRegister.mockRejectedValueOnce(
      new ApiRequestError(429, {
        code: 'TOO_MANY_REQUESTS',
        message: 'Too many requests',
      }),
    )

    renderRegisterPage()

    await user.type(screen.getByLabelText('Імʼя'), 'Олена')
    await user.type(screen.getByLabelText('Прізвище'), 'Коваль')
    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'Password1')
    await user.type(screen.getByLabelText('Повторіть пароль'), 'Password1')
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    expect(await screen.findByText('Забагато спроб реєстрації')).toBeInTheDocument()
    expect(screen.getByText('Спробуйте ще раз через кілька хвилин.')).toBeInTheDocument()
    expect(
      screen.queryByText('Створіть акаунт, щоб купувати квитки й стежити за подіями.'),
    ).not.toBeInTheDocument()
  })

  it('shows generic alert on server or network failure', async () => {
    const user = userEvent.setup()
    mockedRegister.mockRejectedValueOnce(new Error('Network error'))

    renderRegisterPage()

    await user.type(screen.getByLabelText('Імʼя'), 'Олена')
    await user.type(screen.getByLabelText('Прізвище'), 'Коваль')
    await user.type(screen.getByLabelText('Email'), 'olena@gmail.com')
    await user.type(screen.getByLabelText('Пароль'), 'Password1')
    await user.type(screen.getByLabelText('Повторіть пароль'), 'Password1')
    await user.click(screen.getByRole('button', { name: 'Створити акаунт' }))

    expect(await screen.findByText('Не вдалося створити акаунт')).toBeInTheDocument()
    expect(screen.getByText('Помилка сервера. Спробуйте ще раз пізніше.')).toBeInTheDocument()
  })
})
