import { useAuth } from '@/contexts/AuthContext'

export function useRole() {
  const { role } = useAuth()
  return {
    role,
    isMaker: role === 'maker',
    isChecker: role === 'checker',
  }
}
