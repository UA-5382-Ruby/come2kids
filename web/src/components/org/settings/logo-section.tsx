import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { applyApiErrors, UploadDropzone } from '@/components/form'
import { Modal } from '@/components/overlay'
import { Button, ImagePlaceholder, useToast } from '@/components/ui'
import { env } from '@/config'
import type { OrganizationDetails } from '@/types'

/** The API returns Active Storage paths relative to its own origin. */
function resolveLogoUrl(url: string) {
  return url.startsWith('/') ? `${env.apiBaseUrl.replace(/\/$/, '')}${url}` : url
}

interface LogoSectionProps {
  organization: OrganizationDetails
  readOnly: boolean
  /** Uploads the file; rejects with the API error. */
  onUpload: (file: File) => Promise<unknown>
  /** Deletes the logo; rejects with the API error. */
  onDelete: () => Promise<unknown>
}

type Pending = 'upload' | 'delete' | null

export function LogoSection({ organization, readOnly, onUpload, onDelete }: LogoSectionProps) {
  const { t, i18n } = useTranslation(['org', 'common', 'validation'])
  const { toast } = useToast()
  const [pending, setPending] = useState<Pending>(null)
  const [error, setError] = useState<string | null>(null)
  const [isConfirming, setIsConfirming] = useState(false)

  const { logo_url: logoUrl, translations, slug } = organization
  const name =
    (i18n.resolvedLanguage === 'en' ? translations.en?.name : undefined) ??
    translations.uk?.name ??
    slug
  const isBusy = pending !== null

  const onError = (failure: unknown) => {
    // The logo has no form fields: field messages and the general one are shown together.
    const messages: string[] = []
    const generalMessage = applyApiErrors(failure, (_field, fieldError) => {
      if (fieldError.message) messages.push(fieldError.message)
    })
    if (generalMessage) messages.push(generalMessage)

    setError(messages.join(' ') || t('validation:serverError'))
  }

  const run = async (kind: 'upload' | 'delete', action: () => Promise<unknown>, done: string) => {
    setError(null)
    setPending(kind)
    try {
      await action()
      toast({ tone: 'success', message: done })
    } catch (failure) {
      onError(failure)
    } finally {
      setPending(null)
    }
  }

  const uploadFile = (file: File) =>
    run('upload', () => onUpload(file), t('org:settings.logo.uploaded'))

  const deleteLogo = () => {
    setIsConfirming(false)
    return run('delete', onDelete, t('org:settings.logo.deleted'))
  }

  return (
    <section className="flex flex-col gap-4 rounded-lg bg-bg-raised p-6 shadow-elevation-1">
      <h2 className="typo-h4 text-text-primary">{t('org:settings.sections.logo')}</h2>

      <div className="flex flex-wrap items-center gap-4">
        {logoUrl ? (
          <img
            src={resolveLogoUrl(logoUrl)}
            alt={t('org:settings.logo.alt', { name })}
            className="size-32 rounded-md object-cover"
          />
        ) : (
          <ImagePlaceholder ratio="1:1" label={t('org:settings.logo.empty')} className="max-w-32" />
        )}
        {!readOnly && logoUrl && (
          <Button
            variant="danger"
            size="m"
            disabled={isBusy}
            isLoading={pending === 'delete'}
            onClick={() => setIsConfirming(true)}
          >
            {t('org:settings.logo.delete')}
          </Button>
        )}
      </div>

      {!readOnly && (
        <div aria-busy={pending === 'upload' || undefined}>
          <UploadDropzone
            label={t('org:settings.logo.upload')}
            multiple={false}
            disabled={isBusy}
            error={error ?? undefined}
            onValidationError={() => setError(null)}
            onFilesChange={([file]) => void uploadFile(file)}
          />
        </div>
      )}

      <Modal
        type="confirm"
        open={isConfirming}
        onClose={() => setIsConfirming(false)}
        onConfirm={() => void deleteLogo()}
        title={t('org:settings.logo.confirmTitle')}
        closeLabel={t('common:actions.close')}
        confirmLabel={t('common:actions.delete')}
        cancelLabel={t('common:actions.cancel')}
      >
        <p className="typo-body-m text-text-secondary">{t('org:settings.logo.confirmText')}</p>
      </Modal>
    </section>
  )
}
