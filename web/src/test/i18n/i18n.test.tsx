import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useTranslation } from 'react-i18next'
import { I18nProvider, i18n, resources } from '@/i18n'
import { storeLocale } from '@/i18n/storage'
import { useLocale } from '@/utils'

import { AuthContext, type AuthContextValue } from '@/context/auth-context'
import { updatePreferredLocale } from '@/services'

jest.mock('@/services', () => {
  const actual = jest.requireActual<typeof import('@/services')>('@/services')
  return {
    ...actual,
    updatePreferredLocale: jest.fn(),
  }
})

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj)
    .flatMap(([key, value]) => {
      const next = prefix ? `${prefix}.${key}` : key
      if (value && typeof value === 'object') {
        return collectKeys(value as Record<string, unknown>, next)
      }
      return [next]
    })
    .sort()
}

function SampleConsumer() {
  const { t } = useTranslation(['common', 'status', 'validation'])
  const { locale, setLocale } = useLocale()

  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="action">{t('actions.save')}</span>
      <span data-testid="event-status">{t('event.under_review', { ns: 'status' })}</span>
      <span data-testid="ticket-status">{t('ticket.valid', { ns: 'status' })}</span>
      <span data-testid="validation-msg">{t('minLength', { ns: 'validation', min: 8 })}</span>
      <button type="button" onClick={() => setLocale(locale === 'uk' ? 'en' : 'uk')}>
        toggle
      </button>
    </div>
  )
}

describe('i18n', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = ''
    void i18n.changeLanguage('uk')
    jest.mocked(updatePreferredLocale).mockReset()
    jest.mocked(updatePreferredLocale).mockResolvedValue({
      id: 1,
      email: 'user@example.com',
      platform_role: 'user',
      preferred_locale: 'en',
    })
  })

  it('keeps identical translation keys across uk and en for all namespaces', () => {
    expect(collectKeys(resources.uk.common)).toEqual(collectKeys(resources.en.common))
    expect(collectKeys(resources.uk.status)).toEqual(collectKeys(resources.en.status))
    expect(collectKeys(resources.uk.validation)).toEqual(collectKeys(resources.en.validation))
  })

  it('renders Ukrainian translations by default and switches to English via useLocale', () => {
    render(
      <I18nProvider>
        <SampleConsumer />
      </I18nProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('uk')
    expect(screen.getByTestId('action')).toHaveTextContent('Зберегти')
    expect(screen.getByTestId('event-status')).toHaveTextContent('На перевірці')
    expect(screen.getByTestId('ticket-status')).toHaveTextContent('Дійсний')
    expect(screen.getByTestId('validation-msg')).toHaveTextContent(
      'Мінімальна довжина — 8 символів',
    )

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))

    expect(localStorage.getItem('locale')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(screen.getByTestId('locale')).toHaveTextContent('en')
    expect(screen.getByTestId('action')).toHaveTextContent('Save')
    expect(screen.getByTestId('event-status')).toHaveTextContent('Under review')
    expect(screen.getByTestId('ticket-status')).toHaveTextContent('Valid')
    expect(screen.getByTestId('validation-msg')).toHaveTextContent('Minimum length is 8 characters')
  })

  it('restores English locale from localStorage on mount', () => {
    localStorage.setItem('locale', 'en')

    render(
      <I18nProvider>
        <SampleConsumer />
      </I18nProvider>,
    )

    expect(screen.getByTestId('locale')).toHaveTextContent('en')
    expect(screen.getByTestId('action')).toHaveTextContent('Save')
    expect(document.documentElement.lang).toBe('en')
  })

  it('keeps the selected locale in memory when localStorage.setItem throws', async () => {
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })

    function SecondConsumer() {
      const { locale } = useLocale()
      return <span data-testid="second-locale">{locale}</span>
    }

    try {
      const { rerender } = render(
        <I18nProvider>
          <SampleConsumer />
        </I18nProvider>,
      )

      fireEvent.click(screen.getByRole('button', { name: 'toggle' }))

      rerender(
        <I18nProvider>
          <SampleConsumer />
          <SecondConsumer />
        </I18nProvider>,
      )

      expect(screen.getByTestId('locale')).toHaveTextContent('en')
      expect(screen.getByTestId('second-locale')).toHaveTextContent('en')
    } finally {
      setItemSpy.mockRestore()
      storeLocale('uk')
      localStorage.clear()
      await act(async () => {
        await i18n.changeLanguage('uk')
      })
    }
  })
  it('does not call updatePreferredLocale when switching locale as a guest', () => {
    render(
      <I18nProvider>
        <SampleConsumer />
      </I18nProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))

    expect(jest.mocked(updatePreferredLocale)).not.toHaveBeenCalled()
  })

  it('persists locale to backend when an authenticated user switches language', () => {
    const authValue: AuthContextValue = {
      user: {
        id: 1,
        email: 'user@example.com',
        platform_role: 'user',
        preferred_locale: 'uk',
      },
      isLoading: false,
      sessionError: null,
      login: jest.fn(),
      logout: jest.fn(),
      retrySession: jest.fn(),
    }

    render(
      <AuthContext.Provider value={authValue}>
        <I18nProvider>
          <SampleConsumer />
        </I18nProvider>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))

    expect(jest.mocked(updatePreferredLocale)).toHaveBeenCalledWith('en')
    expect(screen.getByTestId('locale')).toHaveTextContent('en')
  })
  it('serializes overlapping locale saves so the latest selection is persisted', async () => {
    let resolveFirst!: (value: AuthContextValue['user']) => void
    jest
      .mocked(updatePreferredLocale)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve as (value: AuthContextValue['user']) => void
          }),
      )
      .mockResolvedValueOnce({
        id: 1,
        email: 'user@example.com',
        platform_role: 'user',
        preferred_locale: 'uk',
      })

    const authValue: AuthContextValue = {
      user: {
        id: 1,
        email: 'user@example.com',
        platform_role: 'user',
        preferred_locale: 'uk',
      },
      isLoading: false,
      sessionError: null,
      login: jest.fn(),
      logout: jest.fn(),
      retrySession: jest.fn(),
    }

    render(
      <AuthContext.Provider value={authValue}>
        <I18nProvider>
          <SampleConsumer />
        </I18nProvider>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))
    fireEvent.click(screen.getByRole('button', { name: 'toggle' }))

    expect(jest.mocked(updatePreferredLocale)).toHaveBeenCalledTimes(1)
    expect(jest.mocked(updatePreferredLocale)).toHaveBeenNthCalledWith(1, 'en')

    resolveFirst({
      id: 1,
      email: 'user@example.com',
      platform_role: 'user',
      preferred_locale: 'en',
    })

    await waitFor(() => {
      expect(jest.mocked(updatePreferredLocale)).toHaveBeenCalledTimes(2)
    })
    expect(jest.mocked(updatePreferredLocale)).toHaveBeenNthCalledWith(2, 'uk')
  })

  it('retries persisting the locale when the previous save failed', async () => {
    jest
      .mocked(updatePreferredLocale)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        id: 1,
        email: 'user@example.com',
        platform_role: 'user',
        preferred_locale: 'en',
      })

    function ExplicitLocaleConsumer() {
      const { setLocale } = useLocale()
      return (
        <button type="button" onClick={() => setLocale('en')}>
          select-en
        </button>
      )
    }

    const authValue: AuthContextValue = {
      user: {
        id: 1,
        email: 'user@example.com',
        platform_role: 'user',
        preferred_locale: 'uk',
      },
      isLoading: false,
      sessionError: null,
      login: jest.fn(),
      logout: jest.fn(),
      retrySession: jest.fn(),
    }

    render(
      <AuthContext.Provider value={authValue}>
        <I18nProvider>
          <ExplicitLocaleConsumer />
        </I18nProvider>
      </AuthContext.Provider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'select-en' }))
    await new Promise((resolve) => setTimeout(resolve, 0))

    fireEvent.click(screen.getByRole('button', { name: 'select-en' }))

    await waitFor(() => {
      expect(jest.mocked(updatePreferredLocale)).toHaveBeenCalledTimes(2)
    })

    await new Promise((resolve) => setTimeout(resolve, 0))
    fireEvent.click(screen.getByRole('button', { name: 'select-en' }))
    expect(jest.mocked(updatePreferredLocale)).toHaveBeenCalledTimes(2)
  })
})
