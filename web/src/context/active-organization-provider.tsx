import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { organizationService } from '@/services'
import type { MyOrganization } from '@/types'
import { readSessionToken } from '@/utils'

import { ActiveOrganizationContext } from './active-organization-context'
import { readActiveOrganizationId, storeActiveOrganizationId } from './active-organization-storage'

interface Settled {
  /** Identifies the request this result belongs to. */
  nonce: number
  /** Last successful list; kept when a later request fails. */
  data: MyOrganization[] | null
  error: unknown
}

interface ActiveOrganizationProviderProps {
  children: ReactNode
}

/**
 * Memberships of the signed-in user and the organization the cabinet works on. Mount it
 * only under authenticated routes: it loads `GET /organizations/my` on mount.
 *
 * The choice is persisted in `localStorage` (`active_organization_id`); `AuthProvider`
 * clears it on logout and login. A response that arrives after the session changed (logout
 * or another login) is dropped, so one user's organizations never show up for the next one.
 */
export function ActiveOrganizationProvider({ children }: ActiveOrganizationProviderProps) {
  const [nonce, setNonce] = useState(0)
  const [settled, setSettled] = useState<Settled | null>(null)
  const [selectedId, setSelectedId] = useState(readActiveOrganizationId)

  useEffect(() => {
    const sessionToken = readSessionToken()
    const controller = new AbortController()
    const isStale = () => controller.signal.aborted || readSessionToken() !== sessionToken

    organizationService.listMine({ signal: controller.signal }).then(
      ({ data }) => {
        if (isStale()) return
        setSettled({ nonce, data, error: null })
      },
      (error: unknown) => {
        if (isStale()) return
        setSettled((previous) => ({ nonce, data: previous?.data ?? null, error }))
      },
    )

    return () => controller.abort()
  }, [nonce])

  const refetch = useCallback(() => setNonce((value) => value + 1), [])

  const setActive = useCallback((id: number) => {
    storeActiveOrganizationId(id)
    setSelectedId(id)
  }, [])

  const value = useMemo(() => {
    const memberships = settled?.data ?? []
    const active =
      memberships.find(({ organization }) => organization.id === selectedId) ??
      memberships.find(({ role }) => role === 'owner') ??
      memberships[0] ??
      null
    const isFetching = settled?.nonce !== nonce
    const isError = !isFetching && settled !== null && settled.data === null

    return {
      memberships,
      active,
      role: active?.role ?? null,
      isLoading: isFetching && settled?.data == null,
      isFetching,
      isError,
      error: isError ? settled.error : null,
      refetch,
      setActive,
    }
  }, [settled, selectedId, nonce, refetch, setActive])

  return (
    <ActiveOrganizationContext.Provider value={value}>
      {children}
    </ActiveOrganizationContext.Provider>
  )
}
