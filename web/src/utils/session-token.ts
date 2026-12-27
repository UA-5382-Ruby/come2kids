const ACCESS_TOKEN_KEY = 'access_token'

/**
 * Identifies the session a request was started in. Compare it with a fresh read when the
 * response arrives: a different value means logout or another login happened meanwhile,
 * and the response must not touch the state of the next user.
 */
export function readSessionToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}
