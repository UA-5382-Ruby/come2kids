import { createInstance, type i18n as I18n } from 'i18next'
import { initReactI18next } from 'react-i18next'
import { auth as enAuth } from './locales/en/auth'
import { common as enCommon } from './locales/en/common'
import { moderation as enModeration } from './locales/en/moderation'
import { org as enOrg } from './locales/en/org'
import { status as enStatus } from './locales/en/status'
import { validation as enValidation } from './locales/en/validation'
import { auth as ukAuth } from './locales/uk/auth'
import { common as ukCommon } from './locales/uk/common'
import { moderation as ukModeration } from './locales/uk/moderation'
import { org as ukOrg } from './locales/uk/org'
import { status as ukStatus } from './locales/uk/status'
import { validation as ukValidation } from './locales/uk/validation'
import { DEFAULT_LOCALE, readStoredLocale } from './storage'

export const DEFAULT_NS = 'common' as const

export const resources = {
  uk: {
    auth: ukAuth,
    common: ukCommon,
    moderation: ukModeration,
    org: ukOrg,
    status: ukStatus,
    validation: ukValidation,
  },
  en: {
    auth: enAuth,
    common: enCommon,
    moderation: enModeration,
    org: enOrg,
    status: enStatus,
    validation: enValidation,
  },
} as const

const i18n: I18n = createInstance()

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: readStoredLocale(),
    fallbackLng: DEFAULT_LOCALE,
    supportedLngs: ['uk', 'en'],
    defaultNS: DEFAULT_NS,
    ns: ['auth', 'common', 'moderation', 'org', 'status', 'validation'],
    initAsync: false,
    interpolation: {
      escapeValue: false,
    },
    react: {
      useSuspense: false,
    },
  })
}

export { i18n }
