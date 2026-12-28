import { useCallback, useContext, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { AuthContext } from '@/context/auth-context'
import { normalizeLocale, readStoredLocale, storeLocale } from '@/i18n'
import { updatePreferredLocale } from '@/services'
import type { AuthUser, PreferredLocale } from '@/types'

const persistedLocales = new WeakMap<AuthUser, PreferredLocale>()
let activeSave: Promise<void> | null = null
let queuedSave: { user: AuthUser; locale: PreferredLocale } | null = null

function getPersistedLocale(user: AuthUser): PreferredLocale | undefined {
  return persistedLocales.get(user) ?? user.preferred_locale
}

function enqueueLocaleSave(user: AuthUser, locale: PreferredLocale): void {
  if (activeSave) {
    queuedSave = { user, locale }
    return
  }

  if (getPersistedLocale(user) === locale) {
    return
  }

  const processQueue = async () => {
    let current: { user: AuthUser; locale: PreferredLocale } | null = { user, locale }

    while (current) {
      if (getPersistedLocale(current.user) !== current.locale) {
        try {
          await updatePreferredLocale(current.locale)
          persistedLocales.set(current.user, current.locale)
        } catch {
          // Keep persistedLocales unchanged so selecting this locale again can retry
        }
      }

      current = queuedSave
      queuedSave = null
    }
  }

  activeSave = processQueue().finally(() => {
    activeSave = null
  })
}

export function useLocale() {
  const { i18n } = useTranslation()
  const auth = useContext(AuthContext)
  const user = auth?.user ?? null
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

      if (user) {
        enqueueLocaleSave(user, next)
      }
    },
    [i18n, user],
  )

  return { locale, setLocale }
}
