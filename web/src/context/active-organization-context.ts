import { createContext, useContext } from 'react'

import type { MyOrganization, OrganizationRole } from '@/types'

export interface ActiveOrganizationContextValue {
  /** Organizations the user owns or manages; empty until loaded and for users without any. */
  memberships: MyOrganization[]
  /** The selected membership, else the first owned one, else the first one. */
  active: MyOrganization | null
  /** Role of the user in `active`. */
  role: OrganizationRole | null
  /** The first load (or a retry after a failed first load) is in flight. */
  isLoading: boolean
  /** A request is in flight, including a background refetch that keeps the list on screen. */
  isFetching: boolean
  /** The list could not be loaded and there is nothing to show; a failed refetch is not an error. */
  isError: boolean
  error: unknown
  /** Loads the list again; the previous list stays visible meanwhile. */
  refetch: () => void
  /** Takes the organization id. An id that is not in the list yet applies once the list has it. */
  setActive: (id: number) => void
}

export const ActiveOrganizationContext = createContext<ActiveOrganizationContextValue | undefined>(
  undefined,
)

export function useActiveOrganization(): ActiveOrganizationContextValue {
  const context = useContext(ActiveOrganizationContext)
  if (!context) {
    throw new Error('useActiveOrganization must be used within an ActiveOrganizationProvider')
  }
  return context
}
