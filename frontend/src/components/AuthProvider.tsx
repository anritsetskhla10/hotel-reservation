import { useCallback, useEffect, useState, type ReactNode } from 'react'

import { getJson, sendWithCsrf } from '../lib/api'
import { AuthContext } from '../lib/authContext'
import type { AuthUser, Hotel } from '../types/api'

function isUnauthorizedError(caught: unknown) {
  return caught instanceof Error && ['HTTP 401', 'HTTP 403'].includes(caught.message)
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(() => new Set())

  useEffect(() => {
    const controller = new AbortController()

    getJson<AuthUser>('/api/auth/me/', controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setUser(data)
        setError(false)
        setLoading(false)
        return getJson<Hotel[]>('/api/favorites/', controller.signal)
          .then((favorites) => {
            if (!controller.signal.aborted) {
              setFavoriteIds(new Set(favorites.map((hotel) => hotel.id)))
            }
          })
          .catch(() => { /* რჩეულების ჩატვირთვა არასავალდებულოა */ })
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setUser(null)
        setFavoriteIds(new Set())
        setError(!isUnauthorizedError(caught))
        setLoading(false)
      })

    return () => controller.abort()
  }, [])

  const refreshAuth = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const data = await getJson<AuthUser>('/api/auth/me/')
      setUser(data)
      setError(false)
      setLoading(false)
      getJson<Hotel[]>('/api/favorites/')
        .then((favorites) => setFavoriteIds(new Set(favorites.map((hotel) => hotel.id))))
        .catch(() => { /* რჩეულების ჩატვირთვა არასავალდებულოა */ })
      return data
    } catch (caught: unknown) {
      setUser(null)
      setFavoriteIds(new Set())
      setError(!isUnauthorizedError(caught))
      setLoading(false)
      return null
    }
  }, [])

  const clearAuth = useCallback(() => {
    setUser(null)
    setFavoriteIds(new Set())
    setError(false)
    setLoading(false)
  }, [])

  const toggleFavorite = useCallback(async (hotelId: number): Promise<boolean> => {
    if (!user) return false
    const wasFavorite = favoriteIds.has(hotelId)

    setFavoriteIds((current) => {
      const next = new Set(current)
      if (wasFavorite) next.delete(hotelId)
      else next.add(hotelId)
      return next
    })

    try {
      const response = await sendWithCsrf(
        `/api/favorites/${hotelId}/`,
        wasFavorite ? 'DELETE' : 'POST',
      )
      if (!response.ok) throw new Error('Favorite toggle failed')
      return true
    } catch {
      setFavoriteIds((current) => {
        const next = new Set(current)
        if (wasFavorite) next.add(hotelId)
        else next.delete(hotelId)
        return next
      })
      return false
    }
  }, [user, favoriteIds])

  return (
    <AuthContext.Provider
      value={{ user, loading, error, favoriteIds, refreshAuth, clearAuth, toggleFavorite }}
    >
      {children}
    </AuthContext.Provider>
  )
}
