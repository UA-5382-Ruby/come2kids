import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiRequestError, getMe, login as loginRequest } from '@/services'
import type { AuthUser, LoginPayload, PreferredLocale } from '@/types'
import { removeActiveOrganizationId } from './active-organization-storage'
import { AuthContext } from './auth-context'
import { i18n, normalizeLocale, storeLocale } from '@/i18n'

const ACCESS_TOKEN_KEY = 'access_token'
const SESSION_RESTORE_TIMEOUT_MS = 8000

function getStoredToken(): string | null {
  try {
    return localStorage.getItem(ACCESS_TOKEN_KEY)
  } catch {
    return null
  }
}

function setStoredToken(token: string): void {
  try {
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
  } catch {
    // Ignore storage errors (e.g. private mode)
  }
}

function removeStoredToken(): void {
  // The chosen organization belongs to the session that is ending.
  removeActiveOrganizationId()
  try {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
  } catch {
    // Ignore storage errors
  }
}

function isUnauthenticatedError(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 401
}

function syncUserLocale(locale: PreferredLocale | undefined): void {
  if (!locale) return
  const normalized = normalizeLocale(locale)
  storeLocale(normalized)
  document.documentElement.lang = normalized
  if (normalizeLocale(i18n.resolvedLanguage ?? i18n.language) !== normalized) {
    void i18n.changeLanguage(normalized)
  }
}

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()))
  const [sessionError, setSessionError] = useState<string | null>(null)
  const [restoreAttempt, setRestoreAttempt] = useState(0)

  useEffect(() => {
    if (!getStoredToken()) {
      return
    }

    let isCancelled = false
    const controller = new AbortController()

    void getMe({
      skipAuthRedirect: true,
      timeout: SESSION_RESTORE_TIMEOUT_MS,
      signal: controller.signal,
    })
      .then((profile) => {
        if (isCancelled) return
        setUser(profile)
        syncUserLocale(profile.preferred_locale)
        setSessionError(null)
      })
      .catch((error: unknown) => {
        if (isCancelled) return

        if (isUnauthenticatedError(error)) {
          removeStoredToken()
          setUser(null)
          setSessionError(null)
        } else {
          setUser(null)
          setSessionError('Не вдалося відновити сесію. Перевірте зʼєднання та спробуйте ще раз.')
        }
      })
      .finally(() => {
        if (isCancelled) return
        setIsLoading(false)
      })

    return () => {
      isCancelled = true
      controller.abort()
    }
  }, [restoreAttempt])

  const retrySession = useCallback(() => {
    if (!getStoredToken()) {
      setSessionError(null)
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setSessionError(null)
    setRestoreAttempt((prev) => prev + 1)
  }, [])

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const { access_token } = await loginRequest(payload)
    // A new session must not inherit the organization chosen in the previous one.
    removeActiveOrganizationId()
    setStoredToken(access_token)
    setSessionError(null)

    try {
      const profile = await getMe({
        skipAuthRedirect: true,
        timeout: SESSION_RESTORE_TIMEOUT_MS,
      })
      setUser(profile)
      syncUserLocale(profile.preferred_locale)
      return profile
    } catch (error) {
      if (isUnauthenticatedError(error)) {
        removeStoredToken()
        setUser(null)
      } else {
        setSessionError('Не вдалося завантажити профіль. Спробуйте ще раз.')
      }
      throw error
    }
  }, [])

  const logout = useCallback(() => {
    removeStoredToken()
    setUser(null)
    setSessionError(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      sessionError,
      login,
      logout,
      retrySession,
    }),
    [user, isLoading, sessionError, login, logout, retrySession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
