import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/services/api-client'
import { queryKeys } from '@/api/query/keys'

export interface Category {
  id: number
  name: string
  slug: string
  description?: string | null
}

export interface UseCategoriesOptions {
  locale?: string
  enabled?: boolean
}

export function useCategories(options: UseCategoriesOptions = {}) {
  const { locale, enabled = true } = options

  return useQuery({
    queryKey: queryKeys.categories.list({ locale }),
    queryFn: () =>
      apiRequest<Category[]>('/api/v1/categories', {
        params: locale ? { locale } : undefined,
      }),
    enabled,
  })
}
