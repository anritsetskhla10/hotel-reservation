import { createContext, useContext } from 'react'

import type { AuthUser } from '../types/api'

export type AuthContextValue = {
  user: AuthUser | null
  loading: boolean
  error: boolean
  favoriteIds: Set<number>
  refreshAuth: () => Promise<AuthUser | null>
  clearAuth: () => void
  toggleFavorite: (hotelId: number) => Promise<boolean>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
