import { useActiveOrganization } from '@/context/active-organization-context'

/**
 * Organization the cabinet works on (the active one of `ActiveOrganizationProvider`).
 * Only for pages rendered under `RequireOrganization`, which guarantees one exists.
 */
export function useCurrentOrganization() {
  const { active } = useActiveOrganization()
  if (!active) {
    throw new Error('useCurrentOrganization must be used inside RequireOrganization')
  }
  return active.organization
}
