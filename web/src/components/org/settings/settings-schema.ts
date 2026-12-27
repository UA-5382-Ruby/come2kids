import { z } from 'zod'
import type { OrganizationDetails, UpdateOrganizationInput } from '@/types'

/** Zod messages are keys of `org:settings.errors`, translated at render time. */
export type SettingsErrorKey =
  'required' | 'email' | 'url' | 'nameTooLong' | 'phoneTooLong' | 'cityTooLong'

const key = (value: SettingsErrorKey) => value

const name = z.string().trim().max(150, key('nameTooLong'))

function isHttpUrl(value: string) {
  return /^https?:\/\//i.test(value) && URL.canParse(value)
}

export const settingsSchema = z.object({
  translations: z.object({
    uk: z.object({
      name: name.min(1, key('required')),
      description: z.string().trim().min(1, key('required')),
    }),
    en: z
      .object({ name, description: z.string().trim() })
      .refine((en) => en.name !== '' || en.description === '', {
        path: ['name'],
        message: key('required'),
      }),
  }),
  contact_email: z
    .string()
    .trim()
    .min(1, key('required'))
    .pipe(z.email(key('email'))),
  phone: z.string().trim().max(32, key('phoneTooLong')),
  website: z
    .string()
    .trim()
    .refine((value) => value === '' || isHttpUrl(value), key('url')),
  address: z.string().trim(),
  city: z.string().trim().max(100, key('cityTooLong')),
})

export type SettingsValues = z.infer<typeof settingsSchema>

/** Fields in page order: the first failing one gets the focus. */
export const SETTINGS_FIELDS = [
  'translations.uk.name',
  'translations.uk.description',
  'translations.en.name',
  'translations.en.description',
  'contact_email',
  'phone',
  'website',
  'address',
  'city',
] as const

export type SettingsField = (typeof SETTINGS_FIELDS)[number]

export function isSettingsField(field: string): field is SettingsField {
  return (SETTINGS_FIELDS as readonly string[]).includes(field)
}

export function toFormValues(organization: OrganizationDetails): SettingsValues {
  const { uk, en } = organization.translations

  return {
    translations: {
      uk: { name: uk?.name ?? '', description: uk?.description ?? '' },
      en: { name: en?.name ?? '', description: en?.description ?? '' },
    },
    contact_email: organization.contact_email,
    phone: organization.phone ?? '',
    website: organization.website ?? '',
    address: organization.address ?? '',
    city: organization.city ?? '',
  }
}

/** Every field is sent: an empty string clears it, a blank `en` block deletes the translation. */
export function toUpdateInput(values: SettingsValues): UpdateOrganizationInput {
  return { ...values }
}
