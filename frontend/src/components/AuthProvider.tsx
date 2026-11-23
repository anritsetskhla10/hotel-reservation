import { useCallback, useEffect, useState, type ReactNode } from 'react'

import { getJson } from '../lib/api'
import { AuthContext } from '../lib/authContext'
import type { AuthUser } from '../types/api'

function isUnauthorizedError(caught: unknown) {
  return caught instanceof Error && ['HTTP 401', 'HTTP 403'].includes(caught.message)
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    getJson<AuthUser>('/api/auth/me/', controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setUser(data)
        setError(false)
        setLoading(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setUser(null)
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
      return data
    } catch (caught: unknown) {
      setUser(null)
      setError(!isUnauthorizedError(caught))
      setLoading(false)
      return null
    }
  }, [])

  const clearAuth = useCallback(() => {
    setUser(null)
    setError(false)
    setLoading(false)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, error, refreshAuth, clearAuth }}>
      {children}
    </AuthContext.Provider>
  )
}
