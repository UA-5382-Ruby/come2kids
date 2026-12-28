import { apiRequest } from './api-client'
import type {
  AuthUser,
  LoginPayload,
  LoginResponse,
  MessageResponse,
  PlatformRole,
  PreferredLocale,
  RegisterPayload,
  RegisterResponse,
} from '@/types'

interface UserProfileResponse {
  id: number
  email: string
  platform_role: PlatformRole
  first_name?: string
  last_name?: string
  preferred_locale?: PreferredLocale
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/v1/auth/login', {
    method: 'POST',
    data: payload,
    skipAuthRedirect: true,
  })
}

export async function register(payload: RegisterPayload): Promise<RegisterResponse> {
  return apiRequest<RegisterResponse>('/api/v1/auth/register', {
    method: 'POST',
    data: payload,
  })
}

export async function resendConfirmation(email: string): Promise<MessageResponse> {
  return apiRequest<MessageResponse>('/api/v1/auth/resend-confirmation', {
    method: 'POST',
    data: { email },
  })
}

export async function getMe(options?: {
  skipAuthRedirect?: boolean
  timeout?: number
  signal?: AbortSignal
}): Promise<AuthUser> {
  const profile = await apiRequest<UserProfileResponse>('/api/v1/users/me', {
    method: 'GET',
    skipAuthRedirect: options?.skipAuthRedirect,
    timeout: options?.timeout,
    signal: options?.signal,
  })

  return {
    id: profile.id,
    email: profile.email,
    platform_role: profile.platform_role,
    first_name: profile.first_name,
    last_name: profile.last_name,
    preferred_locale: profile.preferred_locale,
  }
}

export async function updatePreferredLocale(locale: PreferredLocale): Promise<AuthUser> {
  const profile = await apiRequest<UserProfileResponse>('/api/v1/users/me', {
    method: 'PUT',
    data: { user: { preferred_locale: locale } },
    skipAuthRedirect: true,
  })

  return {
    id: profile.id,
    email: profile.email,
    platform_role: profile.platform_role,
    first_name: profile.first_name,
    last_name: profile.last_name,
    preferred_locale: profile.preferred_locale,
  }
}
