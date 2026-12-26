import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import { queryKeys } from '@/api/query/keys'
import type { ResponseOf } from '@/api/types'

export interface UseCategoriesOptions {
  locale?: string
  enabled?: boolean
}

type CategoriesResponse = ResponseOf<'/api/v1/categories', 'get'>
export type Category = CategoriesResponse['data'][number]

export function useCategories(options: UseCategoriesOptions = {}) {
  const { locale, enabled = true } = options

  return useQuery({
    queryKey: queryKeys.categories.list({ locale }),
    queryFn: ({ signal }) =>
      apiRequest<CategoriesResponse>('/api/v1/categories', {
        params: locale ? { locale } : undefined,
        signal,
      }),
    enabled,
  })
}
