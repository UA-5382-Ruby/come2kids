import type { ApiError } from '@/types/api'

export type SetFieldError = (field: string, error: { type: string; message: string }) => void

export interface ApplyApiErrorsResult {
  applied: string[]
  generalMessage?: string
}

export function applyApiErrors(error: ApiError, setError: SetFieldError): ApplyApiErrorsResult {
  const result: ApplyApiErrorsResult = { applied: [] }

  const items =
    error.details ??
    (error as ApiError & { errors?: Array<{ field?: string; message: string }> }).errors

  if (items && items.length > 0) {
    for (const item of items) {
      const field = item.field?.trim()
      if (field) {
        setError(field, { type: 'server', message: item.message })
        result.applied.push(field)
      } else if (item.message) {
        result.generalMessage = item.message
      }
    }
  }

  if (result.applied.length === 0 && !result.generalMessage && error.message) {
    result.generalMessage = error.message
  }

  return result
}
