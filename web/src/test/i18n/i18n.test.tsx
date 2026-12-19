import { fireEvent, render, screen } from '@testing-library/react'
import { useTranslation } from 'react-i18next'
import { I18nProvider, i18n, resources } from '@/i18n'
import { useLocale } from '@/utils'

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
})
