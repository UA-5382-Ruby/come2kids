import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { z } from 'zod'

import {
  Alert,
  applyApiErrors,
  AuthCard,
  Button,
  createRequiredSchema,
  DEFAULT_PASSWORD_MIN_LENGTH,
  emailSchema,
  Form,
  Input,
  Link,
  MailIcon,
  PasswordInput,
  Select,
} from '@/components'
import { i18n } from '@/i18n'
import { ApiRequestError, register as registerRequest } from '@/services'
import { useLocale } from '@/utils'
import { useDocumentTitle } from '@/utils/use-document-title'

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/
const MAX_NAME_LENGTH = 100
const MAX_EMAIL_LENGTH = 255

const registerSchema = z
  .object({
    first_name: createRequiredSchema({ max: MAX_NAME_LENGTH }),
    last_name: createRequiredSchema({ max: MAX_NAME_LENGTH }),
    email: emailSchema.refine((value) => value.length <= MAX_EMAIL_LENGTH, {
      error: () => i18n.t('maxLength', { ns: 'validation', max: MAX_EMAIL_LENGTH }),
    }),
    password: z
      .string({ error: () => i18n.t('required', { ns: 'validation' }) })
      .min(1, { error: () => i18n.t('required', { ns: 'validation' }) })
      .min(DEFAULT_PASSWORD_MIN_LENGTH, {
        error: () => i18n.t('passwordMin', { ns: 'validation', min: DEFAULT_PASSWORD_MIN_LENGTH }),
      })
      .regex(PASSWORD_COMPLEXITY_REGEX, {
        error: () => i18n.t('passwordComplexity', { ns: 'validation' }),
      }),
    password_confirmation: z
      .string({ error: () => i18n.t('required', { ns: 'validation' }) })
      .min(1, { error: () => i18n.t('required', { ns: 'validation' }) }),
    preferred_locale: z.enum(['uk', 'en']),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ['password_confirmation'],
    error: () => i18n.t('passwordMismatch', { ns: 'validation' }),
  })

type RegisterFormValues = z.infer<typeof registerSchema>

const REGISTER_FORM_FIELDS = [
  'first_name',
  'last_name',
  'email',
  'password',
  'password_confirmation',
  'preferred_locale',
] as const

type RegisterErrorState = { type: 'too_many_requests' } | { type: 'generic'; message?: string }

export function RegisterPage() {
  const { t } = useTranslation('auth')
  const { locale } = useLocale()
  const navigate = useNavigate()
  const [registerError, setRegisterError] = useState<RegisterErrorState | null>(null)

  useDocumentTitle(t('register.pageTitle'))

  const localeOptions = useMemo(
    () => [
      { value: 'uk', label: t('register.localeUk') },
      { value: 'en', label: t('register.localeEn') },
    ],
    [t],
  )

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      email: '',
      password: '',
      password_confirmation: '',
      preferred_locale: locale,
    },
  })

  const {
    register,
    setError,
    formState: { errors, isSubmitting },
  } = form

  const handleSubmit = async (values: RegisterFormValues) => {
    setRegisterError(null)

    try {
      const email = values.email ?? ''
      const response = await registerRequest({ ...values, email })
      navigate('/register/check-email', {
        state: {
          email: response.user.email || email,
          sentAt: Date.now(),
        },
      })
    } catch (error: unknown) {
      if (error instanceof ApiRequestError) {
        if (error.status === 429 || error.code === 'TOO_MANY_REQUESTS') {
          setRegisterError({ type: 'too_many_requests' })
          return
        }

        if (error.status === 422) {
          const generalMessage = applyApiErrors(error, setError, {
            knownFields: REGISTER_FORM_FIELDS,
          })
          if (generalMessage) {
            setRegisterError({ type: 'generic', message: generalMessage })
          }
          return
        }
      }

      setRegisterError({ type: 'generic' })
    }
  }

  const renderAlert = () => {
    if (!registerError) return null

    if (registerError.type === 'too_many_requests') {
      return (
        <Alert tone="danger" title={t('register.errors.tooManyRequestsTitle')}>
          {t('register.errors.tooManyRequestsDescription')}
        </Alert>
      )
    }

    return (
      <Alert tone="danger" title={t('register.errors.genericTitle')}>
        {registerError.message ?? t('serverError', { ns: 'validation' })}
      </Alert>
    )
  }

  return (
    <div className="px-4 py-12 sm:py-16">
      <AuthCard
        title={t('register.title')}
        subtitle={registerError ? undefined : t('register.subtitle')}
        footer={
          <>
            {t('register.haveAccount')}{' '}
            <Link as={RouterLink} to="/login">
              {t('register.loginLink')}
            </Link>
          </>
        }
      >
        {renderAlert()}

        <Form
          form={form}
          onSubmit={handleSubmit}
          onInvalid={() => setRegisterError(null)}
          handleApiErrors={false}
          showRootError={false}
          className="gap-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label={t('register.firstNameLabel')}
              autoComplete="given-name"
              placeholder={t('register.firstNamePlaceholder')}
              readOnly={isSubmitting}
              error={errors.first_name?.message}
              {...register('first_name')}
            />

            <Input
              label={t('register.lastNameLabel')}
              autoComplete="family-name"
              placeholder={t('register.lastNamePlaceholder')}
              readOnly={isSubmitting}
              error={errors.last_name?.message}
              {...register('last_name')}
            />
          </div>

          <Input
            label={t('register.emailLabel')}
            type="email"
            autoComplete="email"
            placeholder={t('register.emailPlaceholder')}
            leftIcon={<MailIcon />}
            readOnly={isSubmitting}
            error={errors.email?.message}
            {...register('email')}
          />

          <PasswordInput
            label={t('register.passwordLabel')}
            autoComplete="new-password"
            readOnly={isSubmitting}
            showPasswordLabel={t('register.showPassword')}
            hidePasswordLabel={t('register.hidePassword')}
            error={errors.password?.message}
            {...register('password')}
          />

          <PasswordInput
            label={t('register.passwordConfirmationLabel')}
            autoComplete="new-password"
            readOnly={isSubmitting}
            showPasswordLabel={t('register.showPassword')}
            hidePasswordLabel={t('register.hidePassword')}
            error={errors.password_confirmation?.message}
            {...register('password_confirmation')}
          />

          <Select
            label={t('register.localeLabel')}
            options={localeOptions}
            disabled={isSubmitting}
            error={errors.preferred_locale?.message}
            {...register('preferred_locale')}
          />

          <Button type="submit" variant="primary" size="l" fullWidth isLoading={isSubmitting}>
            {t('register.submit')}
          </Button>
        </Form>
      </AuthCard>
    </div>
  )
}
