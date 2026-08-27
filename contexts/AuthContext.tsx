'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { User, getStoredUser, clearAuthCookie } from '@/lib/auth'

interface AuthContextValue {
  user: User | null
  role: 'maker' | 'checker' | 'superadmin' | null
  isLoading: boolean
  logout: () => void
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  role: null,
  isLoading: true,
  logout: () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const stored = getStoredUser()
    setUser(stored)
    setIsLoading(false)
  }, [])

  const logout = () => {
    clearAuthCookie()
    setUser(null)
    router.push('/login')
  }

  return (
    <AuthContext.Provider
      value={{ user, role: user?.role ?? null, isLoading, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
