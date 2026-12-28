import { useCallback, useContext, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthContext } from '@/context/auth-context'
import { normalizeLocale, readStoredLocale, storeLocale } from '@/i18n'
import { updatePreferredLocale } from '@/services'
import type { PreferredLocale } from '@/types'

export function useLocale() {
  const { i18n } = useTranslation()
  const auth = useContext(AuthContext)
  const isAuthenticated = Boolean(auth?.user)
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language)

  useEffect(() => {
    const stored = readStoredLocale()
    if (normalizeLocale(i18n.resolvedLanguage ?? i18n.language) !== stored) {
      void i18n.changeLanguage(stored)
    }
  }, [i18n])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const setLocale = useCallback(
    (next: PreferredLocale) => {
      storeLocale(next)
      document.documentElement.lang = next
      void i18n.changeLanguage(next)

      if (isAuthenticated && next !== locale) {
        void updatePreferredLocale(next).catch(() => undefined)
      }
    },
    [i18n, isAuthenticated, locale],
  )

  return { locale, setLocale }
}
