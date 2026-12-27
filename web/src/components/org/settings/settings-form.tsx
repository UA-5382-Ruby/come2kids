import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useState } from 'react'
import { useController, useForm, type Control, type FieldErrors } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { applyApiErrors, Input, LocaleTabs, Textarea } from '@/components/form'
import { Alert, Button, useToast } from '@/components/ui'
import type { OrganizationDetails, PreferredLocale, UpdateOrganizationInput } from '@/types'
import {
  isSettingsField,
  SETTINGS_FIELDS,
  settingsSchema,
  toFormValues,
  toUpdateInput,
  type SettingsErrorKey,
  type SettingsField,
  type SettingsValues,
} from './settings-schema'

const CARD_CLASS = 'flex flex-col gap-4 rounded-lg bg-bg-raised p-6 shadow-elevation-1'

/** Reads a dotted field path from RHF's nested errors or dirtyFields. */
function valueAt(tree: object, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], tree)
}

interface FieldProps {
  control: Control<SettingsValues>
  name: SettingsField
  label: string
  disabled: boolean
  readOnly: boolean
  multiline?: boolean
  type?: 'email' | 'tel' | 'url'
}

function SettingsFieldControl({ control, name, label, multiline, type, ...state }: FieldProps) {
  const { t } = useTranslation('org')
  const {
    field,
    fieldState: { error },
  } = useController({ control, name })

  const message =
    error &&
    (error.type === 'server'
      ? error.message
      : t(`settings.errors.${error.message as SettingsErrorKey}`))

  const props = { ...state, label, error: message }

  return multiline ? (
    <Textarea {...field} {...props} />
  ) : (
    <Input {...field} {...props} type={type} />
  )
}

interface SettingsFormProps {
  organization: OrganizationDetails
  readOnly: boolean
  /** Sends the update and resolves with the saved organization; rejects with the API error. */
  onSave: (input: UpdateOrganizationInput) => Promise<OrganizationDetails>
}

export function SettingsForm({ organization, readOnly, onSave }: SettingsFormProps) {
  const { t } = useTranslation('org')
  const { toast } = useToast()
  const id = useId()
  const [isPending, setIsPending] = useState(false)
  const [locale, setLocale] = useState<PreferredLocale>('uk')
  const [focusTarget, setFocusTarget] = useState<{ name: SettingsField } | null>(null)
  const [generalError, setGeneralError] = useState<string | null>(null)

  const { control, handleSubmit, reset, setError, setFocus, formState } = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    values: toFormValues(organization),
    // A background refetch updates untouched fields only.
    resetOptions: { keepDirtyValues: true, keepErrors: true },
    shouldFocusError: false,
  })

  // Runs after the render that revealed the locale panel holding the field.
  useEffect(() => {
    if (focusTarget) setFocus(focusTarget.name)
  }, [focusTarget, setFocus])

  const focusField = (name: SettingsField) => {
    if (name.startsWith('translations.uk.')) setLocale('uk')
    if (name.startsWith('translations.en.')) setLocale('en')
    setFocusTarget({ name })
  }

  const onInvalid = (errors: FieldErrors<SettingsValues>) => {
    const first = SETTINGS_FIELDS.find((name) => valueAt(errors, name))
    if (first) focusField(first)
  }

  const onError = (error: unknown) => {
    const failed: SettingsField[] = []

    // Fields the form does not know (and `base`) come back as one general message. Without a
    // server payload the message would be a technical one from the HTTP client.
    const generalMessage = applyApiErrors<SettingsValues>(
      error,
      (field, fieldError) => {
        setError(field, fieldError)
        if (isSettingsField(field)) failed.push(field)
      },
      { knownFields: SETTINGS_FIELDS, fallbackMessage: t('settings.errors.save') },
    )
    setGeneralError(generalMessage)

    const first = SETTINGS_FIELDS.find((name) => failed.includes(name))
    if (first) focusField(first)
  }

  const onSubmit = async (values: SettingsValues) => {
    setGeneralError(null)
    setIsPending(true)
    try {
      const saved = await onSave(toUpdateInput(values))
      // resetOptions would otherwise keep the pre-save input over the saved value.
      reset(toFormValues(saved), { keepDirtyValues: false, keepErrors: false })
      toast({ tone: 'success', message: t('settings.saved') })
    } catch (error) {
      onError(error)
    } finally {
      setIsPending(false)
    }
  }

  const fieldState = { control, disabled: readOnly, readOnly: isPending }
  const { translations } = formState.errors
  // Not formState.isDirty: a `values` update with keepDirtyValues reports false despite edits.
  // Reading dirtyFields also subscribes to it, which keepDirtyValues relies on.
  const hasChanges = SETTINGS_FIELDS.some((name) => Boolean(valueAt(formState.dirtyFields, name)))

  return (
    <form noValidate className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit, onInvalid)}>
      {generalError && <Alert tone="danger">{generalError}</Alert>}

      <section className={CARD_CLASS}>
        <h2 className="typo-h4 text-text-primary">{t('settings.sections.description')}</h2>
        <LocaleTabs
          id={id}
          value={locale}
          onChange={setLocale}
          errors={{ uk: Boolean(translations?.uk), en: Boolean(translations?.en) }}
          getPanelId={(panel) => `${id}-panel-${panel}`}
          className="self-start"
        />
        {(['uk', 'en'] as const).map((panel) => (
          <div
            key={panel}
            id={`${id}-panel-${panel}`}
            role="tabpanel"
            aria-labelledby={`${id}-tab-${panel}`}
            hidden={panel !== locale}
            className={panel === locale ? 'flex flex-col gap-4' : undefined}
          >
            {panel === 'en' && (
              <p className="typo-body-s text-text-secondary">{t('settings.englishHint')}</p>
            )}
            <SettingsFieldControl
              {...fieldState}
              name={`translations.${panel}.name`}
              label={t('settings.fields.name')}
            />
            <SettingsFieldControl
              {...fieldState}
              name={`translations.${panel}.description`}
              label={t('settings.fields.description')}
              multiline
            />
          </div>
        ))}
      </section>

      <section className={CARD_CLASS}>
        <h2 className="typo-h4 text-text-primary">{t('settings.sections.contacts')}</h2>
        <SettingsFieldControl
          {...fieldState}
          name="contact_email"
          label={t('settings.fields.contactEmail')}
          type="email"
        />
        <SettingsFieldControl
          {...fieldState}
          name="phone"
          label={t('settings.fields.phone')}
          type="tel"
        />
        <SettingsFieldControl
          {...fieldState}
          name="website"
          label={t('settings.fields.website')}
          type="url"
        />
        <SettingsFieldControl {...fieldState} name="address" label={t('settings.fields.address')} />
        <SettingsFieldControl {...fieldState} name="city" label={t('settings.fields.city')} />
      </section>

      {!readOnly && (
        <Button
          type="submit"
          variant="brand"
          className="self-start"
          disabled={!hasChanges}
          isLoading={isPending}
        >
          {t('settings.save')}
        </Button>
      )}
    </form>
  )
}
