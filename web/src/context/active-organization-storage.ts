export const ACTIVE_ORGANIZATION_STORAGE_KEY = 'active_organization_id'

export function readActiveOrganizationId(): number | null {
  try {
    const raw = localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)
    if (raw === null) return null
    const id = Number(raw)
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export function storeActiveOrganizationId(id: number): void {
  try {
    localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, String(id))
  } catch {
    // Ignore storage errors: the selection still lives in React state
  }
}

export function removeActiveOrganizationId(): void {
  try {
    localStorage.removeItem(ACTIVE_ORGANIZATION_STORAGE_KEY)
  } catch {
    // Ignore storage errors
  }
}
