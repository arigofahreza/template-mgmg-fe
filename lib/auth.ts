// template-mgmg-fe/lib/auth.ts

export interface User {
  id: string
  email: string
  username: string
  role: 'maker' | 'checker' | 'superadmin'
  is_active: boolean
}

const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'

export function setAuthCookie(token: string, user: User): void {
  // Cookie for middleware (route protection)
  document.cookie = `${TOKEN_KEY}=${token}; path=/; max-age=${8 * 3600}; SameSite=Lax`
  // localStorage for easy client-side access
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function clearAuthCookie(): void {
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0`
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(TOKEN_KEY)
}

export function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as User
  } catch {
    return null
  }
}
