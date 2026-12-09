import { createContext, useContext } from 'react'

import type { Booking, RoomType } from '../types/api'

export type Locale = 'ka' | 'en'

export type I18nContextValue = {
  locale: Locale
  setLocale: (next: Locale) => void
  t: (ka: string, en: string) => string
  localized: (ka: string, en?: string | null) => string
  cityName: (name: string) => string
  amenityName: (slug: string, fallback: string) => string
  roomTypeName: (type: RoomType, fallback?: string) => string
  bookingStatusName: (status: Booking['status'], fallback?: string) => string
  hotelStatusName: (status: 'pending' | 'published', fallback?: string) => string
  formatDate: (isoDate: string) => string
}

export const I18nContext = createContext<I18nContextValue | null>(null)

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return context
}
