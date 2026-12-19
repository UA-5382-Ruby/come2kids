import { useId, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { useTranslation } from 'react-i18next'

import '@/i18n'
import { cn } from '@/utils'

import { UploadIcon, XIcon } from './form-icons'
import {
  DEFAULT_ACCEPTED_IMAGE_TYPES,
  DEFAULT_MAX_FILES,
  DEFAULT_MAX_FILE_SIZE_MB,
  formatMimeLabels,
  validateUploadFiles,
} from './upload-validation'
import type { UploadValidationError } from './upload-validation'

export interface UploadDropzoneProps {
  id?: string
  label?: string
  files?: readonly File[]
  onFilesChange: (files: File[]) => void
  onValidationError?: (message: string | null) => void
  acceptedTypes?: readonly string[]
  maxSizeMb?: number
  maxFiles?: number
  multiple?: boolean
  error?: string
  helperText?: string
  disabled?: boolean
  className?: string
}

export function UploadDropzone({
  id,
  label,
  files = [],
  onFilesChange,
  onValidationError,
  acceptedTypes = DEFAULT_ACCEPTED_IMAGE_TYPES,
  maxSizeMb = DEFAULT_MAX_FILE_SIZE_MB,
  maxFiles = DEFAULT_MAX_FILES,
  multiple = true,
  error,
  helperText,
  disabled = false,
  className,
}: UploadDropzoneProps) {
  const { t } = useTranslation(['common', 'validation'])
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`
  const inputRef = useRef<HTMLInputElement>(null)

  const [isDragging, setIsDragging] = useState(false)
  const [internalError, setInternalError] = useState<UploadValidationError | null>(null)

  function formatValidationError(err: UploadValidationError | null): string | undefined {
    if (!err) return undefined
    if (err.code === 'fileType') {
      return t('fileType', { ns: 'validation', formats: err.formats })
    }
    if (err.code === 'fileSize') {
      return t('fileSize', { ns: 'validation', maxMb: err.maxMb })
    }
    return t('maxFiles', { ns: 'validation', max: err.max })
  }

  const displayedError = error ?? formatValidationError(internalError)
  const effectiveMaxFiles = multiple ? maxFiles : 1

  function processFiles(fileList: FileList | null) {
    if (disabled || !fileList || fileList.length === 0) return

    const incoming = Array.from(fileList)
    const { validFiles, error: validationError } = validateUploadFiles({
      incoming,
      existingCount: multiple ? files.length : 0,
      acceptedTypes,
      maxSizeMb,
      maxFiles: effectiveMaxFiles,
    })

    setInternalError(validationError)
    onValidationError?.(formatValidationError(validationError) ?? null)

    if (validFiles.length > 0) {
      onFilesChange(multiple ? [...files, ...validFiles] : [validFiles[0]])
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    processFiles(event.target.files)
    event.target.value = ''
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    if (!disabled) {
      setIsDragging(true)
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false)
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    processFiles(event.dataTransfer.files)
  }

  function handleRemove(indexToRemove: number) {
    if (disabled) return
    setInternalError(null)
    onValidationError?.(null)
    onFilesChange(files.filter((_, index) => index !== indexToRemove))
  }

  const isDefaultAcceptedTypes =
    acceptedTypes.length === DEFAULT_ACCEPTED_IMAGE_TYPES.length &&
    DEFAULT_ACCEPTED_IMAGE_TYPES.every((type) => acceptedTypes.includes(type))

  const defaultHint = isDefaultAcceptedTypes
    ? t('form.uploadHint', { maxMb: maxSizeMb })
    : t('form.uploadHintWithFormats', {
        formats: formatMimeLabels(acceptedTypes),
        maxMb: maxSizeMb,
      })

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && (
        <label
          htmlFor={inputId}
          className={cn('text-sm font-medium text-ink-900', disabled && 'text-ink-400')}
        >
          {label}
        </label>
      )}

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-describedby={displayedError ? errorId : undefined}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(event) => {
          if (!disabled && (event.key === 'Enter' || event.key === ' ')) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          'flex min-h-[168px] flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-center transition-colors',
          'focus-visible:shadow-focus-ring focus-visible:outline-none',
          disabled
            ? 'cursor-not-allowed border-ink-200 bg-surface-muted text-ink-400'
            : displayedError
              ? 'cursor-pointer border-danger bg-danger-subtle/30 hover:border-danger'
              : isDragging
                ? 'cursor-pointer border-brand bg-brand-subtle'
                : 'cursor-pointer border-accent bg-surface-raised hover:border-brand hover:bg-brand-subtle',
        )}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          tabIndex={-1}
          accept={acceptedTypes.join(',')}
          multiple={multiple}
          disabled={disabled}
          onChange={handleInputChange}
          className="sr-only"
        />

        <UploadIcon className={cn(disabled ? 'text-ink-400' : 'text-brand')} />

        <p className={cn('text-base font-medium', disabled ? 'text-ink-400' : 'text-ink-900')}>
          {t('form.uploadDropHere')}
        </p>

        <p className="text-xs text-ink-600">{helperText ?? defaultHint}</p>
      </div>

      {displayedError && (
        <p id={errorId} role="alert" className="px-2 text-xs text-danger">
          {displayedError}
        </p>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-2">
          {files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="flex items-center justify-between gap-3 rounded-md border border-ink-200 bg-surface-raised px-4 py-2 text-sm text-ink-900"
            >
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                disabled={disabled}
                aria-label={`${t('form.removeFile')}: ${file.name}`}
                onClick={() => handleRemove(index)}
                className="inline-flex cursor-pointer items-center justify-center rounded-full p-1 text-ink-600 hover:text-danger focus-visible:shadow-focus-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:text-ink-400"
              >
                <XIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
