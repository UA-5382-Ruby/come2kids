export const DEFAULT_ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const DEFAULT_MAX_FILE_SIZE_MB = 5
export const DEFAULT_MAX_FILES = 10

export type UploadValidationError =
  | { code: 'fileType'; formats: string }
  | { code: 'fileSize'; maxMb: number }
  | { code: 'maxFiles'; max: number }

export interface ValidateUploadFilesOptions {
  incoming: readonly File[]
  existingCount: number
  acceptedTypes?: readonly string[]
  maxSizeMb?: number
  maxFiles?: number
}

export interface ValidateUploadFilesResult {
  validFiles: File[]
  error: UploadValidationError | null
}

export function formatMimeLabels(types: readonly string[]): string {
  return types
    .map((type) => {
      const subtype = type.split('/')[1] ?? type
      return subtype.toUpperCase()
    })
    .join(', ')
}

export function validateUploadFiles({
  incoming,
  existingCount,
  acceptedTypes = DEFAULT_ACCEPTED_IMAGE_TYPES,
  maxSizeMb = DEFAULT_MAX_FILE_SIZE_MB,
  maxFiles = DEFAULT_MAX_FILES,
}: ValidateUploadFilesOptions): ValidateUploadFilesResult {
  const maxBytes = maxSizeMb * 1024 * 1024
  const validFiles: File[] = []
  let error: UploadValidationError | null = null

  for (const file of incoming) {
    if (!acceptedTypes.includes(file.type)) {
      error ??= { code: 'fileType', formats: formatMimeLabels(acceptedTypes) }
      continue
    }

    if (file.size > maxBytes) {
      error ??= { code: 'fileSize', maxMb: maxSizeMb }
      continue
    }

    if (existingCount + validFiles.length >= maxFiles) {
      error ??= { code: 'maxFiles', max: maxFiles }
      continue
    }

    validFiles.push(file)
  }

  return { validFiles, error }
}
