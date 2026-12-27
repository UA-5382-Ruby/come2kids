import { z } from 'zod'
import type { CreateOrganizationInput } from '@/types'

export const NAME_MAX_LENGTH = 150

/** Schema messages are keys of the `validation` namespace, translated at render time. */
export type ValidationKey = 'required' | 'email' | 'maxLength'

const message = (key: ValidationKey) => ({ error: key })

const name = z.string().trim().max(NAME_MAX_LENGTH, message('maxLength'))
const description = z.string().trim()

export const createOrganizationSchema = z.object({
  translations: z.object({
    uk: z.object({
      name: name.min(1, message('required')),
      description: description.min(1, message('required')),
    }),
    en: z.object({ name, description }).superRefine((en, context) => {
      if (!en.name && en.description) {
        context.addIssue({ code: 'custom', path: ['name'], message: 'required' })
      }
    }),
  }),
  contact_email: z
    .string()
    .trim()
    .min(1, message('required'))
    .check(z.email(message('email'))),
})

export type CreateOrganizationFormValues = z.infer<typeof createOrganizationSchema>

/** Form fields in the order they appear on the page, which decides what gets focus first. */
export const FIELD_NAMES = [
  'translations.uk.name',
  'translations.uk.description',
  'translations.en.name',
  'translations.en.description',
  'contact_email',
] as const

export type FieldName = (typeof FIELD_NAMES)[number]

export function isFieldName(field: string): field is FieldName {
  return (FIELD_NAMES as readonly string[]).includes(field)
}

export function toCreateOrganizationInput({
  translations: { uk, en },
  contact_email,
}: CreateOrganizationFormValues): CreateOrganizationInput {
  return {
    translations: en.name || en.description ? { uk, en } : { uk },
    contact_email,
  }
}
