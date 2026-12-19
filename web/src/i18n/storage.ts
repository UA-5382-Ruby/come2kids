import type { PreferredLocale } from '@/types'

export const LOCALE_STORAGE_KEY = 'locale'
export const DEFAULT_LOCALE: PreferredLocale = 'uk'

export function normalizeLocale(value: string | null | undefined): PreferredLocale {
  return value === 'en' ? 'en' : DEFAULT_LOCALE
}

export function readStoredLocale(): PreferredLocale {
  try {
    return normalizeLocale(localStorage.getItem(LOCALE_STORAGE_KEY))
  } catch {
    return DEFAULT_LOCALE
  }
}

export function storeLocale(locale: PreferredLocale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    return
  }
}
