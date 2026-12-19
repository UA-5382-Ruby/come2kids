import type { DEFAULT_NS, resources } from './i18n'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof DEFAULT_NS
    resources: (typeof resources)['uk']
  }
}
