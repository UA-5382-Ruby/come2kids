import { Mail, Send } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link as RouterLink, useLocation } from 'react-router-dom'

import { AuthCard, Button, Icon, Link, useToast } from '@/components'
import { ApiRequestError, resendConfirmation } from '@/services'
import { useDocumentTitle } from '@/utils/use-document-title'

export interface CheckEmailLocationState {
  email?: string
  sentAt?: number
}

const RESEND_COOLDOWN_SECONDS = 60

function getInitialCooldown(sentAt?: number): number {
  if (typeof sentAt !== 'number' || !Number.isFinite(sentAt)) {
    return 0
  }

  const elapsedSeconds = Math.floor((Date.now() - sentAt) / 1000)
  if (elapsedSeconds < 0) {
    return RESEND_COOLDOWN_SECONDS
  }

  return Math.max(0, RESEND_COOLDOWN_SECONDS - elapsedSeconds)
}

export function CheckEmailPage() {
  const { t } = useTranslation('auth')
  const { toast } = useToast()
  const location = useLocation()

  const state = location.state as CheckEmailLocationState | null
  const email = typeof state?.email === 'string' && state.email.trim() ? state.email.trim() : null

  const [isResending, setIsResending] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(() =>
    email ? getInitialCooldown(state?.sentAt) : 0,
  )
  const isMountedRef = useRef(true)

  useDocumentTitle(t('checkEmail.pageTitle'))

  useEffect(() => {
    isMountedRef.current = true
    return () => {
      isMountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (resendCooldown <= 0) return

    const timerId = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [resendCooldown])

  const handleResend = async () => {
    if (!email || isResending || resendCooldown > 0) return

    setIsResending(true)
    try {
      await resendConfirmation(email)
      if (!isMountedRef.current) return
      setResendCooldown(RESEND_COOLDOWN_SECONDS)
      toast({
        tone: 'success',
        message: t('checkEmail.resendSuccessToast'),
      })
    } catch (error: unknown) {
      if (!isMountedRef.current) return
      const message =
        error instanceof ApiRequestError && error.status === 429
          ? t('checkEmail.tooManyRequests')
          : t('checkEmail.resendError')
      toast({ tone: 'error', message })
    } finally {
      if (isMountedRef.current) {
        setIsResending(false)
      }
    }
  }

  const resendLabel = isResending
    ? t('checkEmail.resending')
    : resendCooldown > 0
      ? t('checkEmail.resendCooldown', { seconds: resendCooldown })
      : t('checkEmail.resendButton')

  return (
    <div className="px-4 py-12 sm:py-16">
      <AuthCard
        className="text-center"
        icon={
          <span className="inline-flex size-14 items-center justify-center rounded-full bg-bg-accent-subtle text-icon-brand">
            <Icon icon={Mail} size="lg" />
          </span>
        }
        title={t('checkEmail.title')}
        subtitle={
          email ? t('checkEmail.description', { email }) : t('checkEmail.descriptionNoEmail')
        }
        footer={
          <>
            {t('checkEmail.wrongEmail')}{' '}
            <Link as={RouterLink} to="/register">
              {t('checkEmail.registerAgain')}
            </Link>
          </>
        }
      >
        {email && (
          <Button
            type="button"
            variant="secondary"
            size="l"
            fullWidth
            leadingIcon={<Icon icon={Send} />}
            isLoading={isResending}
            disabled={resendCooldown > 0}
            onClick={() => void handleResend()}
          >
            {resendLabel}
          </Button>
        )}
      </AuthCard>
    </div>
  )
}
