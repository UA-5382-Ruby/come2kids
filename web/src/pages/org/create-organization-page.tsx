import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useId, useState } from 'react'
import { get, useForm, type FieldError, type FieldErrors } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Navigate, useNavigate } from 'react-router-dom'

import { applyApiErrors, Input, LocaleTabs, Textarea } from '@/components/form'
import {
  createOrganizationSchema,
  FIELD_NAMES,
  isFieldName,
  NAME_MAX_LENGTH,
  toCreateOrganizationInput,
  type CreateOrganizationFormValues,
  type FieldName,
  type ValidationKey,
} from '@/components/org/create/create-organization-schema'
import { Alert, Button, useToast } from '@/components/ui'
import { useActiveOrganization } from '@/context/active-organization-context'
import { isAlreadyOwnerError, organizationService } from '@/services/organization-service'
import type { PreferredLocale } from '@/types'
import { readSessionToken } from '@/utils'

const LOCALES: readonly PreferredLocale[] = ['uk', 'en']

const DEFAULT_VALUES: CreateOrganizationFormValues = {
  translations: {
    uk: { name: '', description: '' },
    en: { name: '', description: '' },
  },
  contact_email: '',
}

// The slug is generated from the name and has no field of its own.
const FIELD_MAP = { slug: 'translations.uk.name' } as const

export function CreateOrganizationPage() {
  const { t } = useTranslation(['org', 'validation'])
  const navigate = useNavigate()
  const { toast } = useToast()
  const { memberships, setActive, refetch } = useActiveOrganization()
  const tabsId = useId()
  const [activeLocale, setActiveLocale] = useState<PreferredLocale>('uk')
  const [focusRequest, setFocusRequest] = useState<{ field: FieldName } | null>(null)
  const [generalError, setGeneralError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<CreateOrganizationFormValues>({
    resolver: zodResolver(createOrganizationSchema),
    defaultValues: DEFAULT_VALUES,
    // Focus is handled here: a field on a hidden locale tab has to be revealed first.
    shouldFocusError: false,
  })

  // Runs after the render that reveals the field's tab.
  useEffect(() => {
    if (focusRequest) setFocus(focusRequest.field)
  }, [focusRequest, setFocus])

  // A successful creation makes the user an owner too, but it navigates itself.
  const isOwner = memberships.some(({ role }) => role === 'owner')
  if (isOwner && !isSubmitting) {
    return <Navigate to="/org" replace />
  }

  function revealField(field: FieldName) {
    const locale = LOCALES.find((item) => field.startsWith(`translations.${item}.`))
    if (locale) setActiveLocale(locale)
    setFocusRequest({ field })
  }

  function errorText(error: FieldError | undefined) {
    if (!error?.message) return undefined
    if (error.type === 'server') return error.message
    return t(`validation:${error.message as ValidationKey}`, { max: NAME_MAX_LENGTH })
  }

  function showServerErrors(error: unknown) {
    // The policy answers 403 to an existing owner before the service can say ALREADY_OWNER.
    if (isAlreadyOwnerError(error)) {
      // A toast outlives the redirect that the refetched memberships trigger.
      toast({ tone: 'error', message: t('org:create.alreadyOwner') })
      refetch()
      return
    }

    const invalidFields: FieldName[] = []
    const generalMessage = applyApiErrors<CreateOrganizationFormValues>(
      error,
      (field, fieldError) => {
        setError(field, fieldError)
        if (isFieldName(field)) invalidFields.push(field)
      },
      { knownFields: FIELD_NAMES, fieldMap: FIELD_MAP },
    )
    setGeneralError(generalMessage)

    const firstInvalid = FIELD_NAMES.find((field) => invalidFields.includes(field))
    if (firstInvalid) revealField(firstInvalid)
  }

  async function onValid(values: CreateOrganizationFormValues) {
    setGeneralError(null)
    const session = readSessionToken()
    try {
      const { organization } = await organizationService.create(toCreateOrganizationInput(values))
      // Logout (or another login) during the request: the answer belongs to someone else now.
      if (readSessionToken() !== session) return
      toast({ tone: 'success', message: t('org:create.success') })
      setActive(organization.id)
      refetch()
      navigate('/org')
    } catch (error) {
      if (readSessionToken() !== session) return
      showServerErrors(error)
    }
  }

  function onInvalid(invalid: FieldErrors<CreateOrganizationFormValues>) {
    setGeneralError(null)
    const firstInvalid = FIELD_NAMES.find((field) => get(invalid, field))
    if (firstInvalid) revealField(firstInvalid)
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 p-6 md:p-8">
      <div className="flex flex-col gap-2">
        <h1 className="typo-h2 text-text-primary">{t('org:create.title')}</h1>
        <p className="typo-body-m text-text-secondary">{t('org:create.subtitle')}</p>
      </div>

      {generalError && <Alert tone="danger">{generalError}</Alert>}

      <form
        noValidate
        onSubmit={(event) => void handleSubmit(onValid, onInvalid)(event)}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-col gap-4">
          <LocaleTabs
            id={tabsId}
            label={t('org:create.languageTabs')}
            value={activeLocale}
            onChange={setActiveLocale}
            errors={{
              uk: Boolean(errors.translations?.uk),
              en: Boolean(errors.translations?.en),
            }}
            getPanelId={(locale) => `${tabsId}-panel-${locale}`}
            className="self-start"
          />

          {LOCALES.map((locale) => (
            <div
              key={locale}
              id={`${tabsId}-panel-${locale}`}
              role="tabpanel"
              aria-labelledby={`${tabsId}-tab-${locale}`}
              hidden={locale !== activeLocale}
              className="flex flex-col gap-4"
            >
              {locale === 'en' && (
                <p className="typo-body-s text-text-secondary">{t('org:create.englishHint')}</p>
              )}
              <Input
                label={t('org:create.name')}
                aria-required={locale === 'uk' || undefined}
                error={errorText(errors.translations?.[locale]?.name)}
                {...register(`translations.${locale}.name`)}
              />
              <Textarea
                label={t('org:create.description')}
                aria-required={locale === 'uk' || undefined}
                error={errorText(errors.translations?.[locale]?.description)}
                {...register(
                  `translations.${locale}.description`,
                  // Filling the English description is what makes the English name required.
                  locale === 'en' ? { deps: ['translations.en.name'] } : undefined,
                )}
              />
            </div>
          ))}
        </div>

        <Input
          type="email"
          autoComplete="email"
          label={t('org:create.contactEmail')}
          aria-required
          error={errorText(errors.contact_email)}
          {...register('contact_email')}
        />

        <Button type="submit" isLoading={isSubmitting} className="self-start">
          {t('org:create.submit')}
        </Button>
      </form>
    </section>
  )
}
