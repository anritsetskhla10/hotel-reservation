import { useCallback, useEffect, useState, type ReactNode } from 'react'

import { I18nContext, type Locale } from '../lib/i18nContext'
import {
  amenityNamesEn,
  bookingStatusNamesEn,
  cityNamesEn,
  hotelStatusNamesEn,
  roomTypeNamesEn,
  roomTypeNamesKa,
} from '../lib/translations'
import type { Booking, RoomType } from '../types/api'

const STORAGE_KEY = 'darchi.locale'

const kaDateFormatter = new Intl.DateTimeFormat('ka-GE', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const enDateFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

function readInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'ka' || saved === 'en') return saved
  } catch {
    // localStorage მიუწვდომელია
  }
  return 'ka'
}

export default function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale)

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = locale === 'en'
      ? 'Darchi — Hotels & Stays in Georgia'
      : 'დარჩი — სასტუმროები საქართველოში'
    try {
      window.localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      // localStorage მიუწვდომელია
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
  }, [])

  const t = useCallback((ka: string, en: string) => (locale === 'en' ? en : ka), [locale])

  const localized = useCallback(
    (ka: string, en?: string | null) => (locale === 'en' && en ? en : ka),
    [locale],
  )

  const cityName = useCallback(
    (name: string) => (locale === 'en' ? (cityNamesEn[name] ?? name) : name),
    [locale],
  )

  const amenityName = useCallback(
    (slug: string, fallback: string) => (locale === 'en' ? (amenityNamesEn[slug] ?? fallback) : fallback),
    [locale],
  )

  const roomTypeName = useCallback(
    (type: RoomType, fallback?: string) => (
      locale === 'en' ? roomTypeNamesEn[type] : (fallback || roomTypeNamesKa[type])
    ),
    [locale],
  )

  const bookingStatusName = useCallback(
    (status: Booking['status'], fallback?: string) => (
      locale === 'en' ? bookingStatusNamesEn[status] : (fallback || status)
    ),
    [locale],
  )

  const hotelStatusName = useCallback(
    (status: 'pending' | 'published', fallback?: string) => (
      locale === 'en' ? hotelStatusNamesEn[status] : (fallback || status)
    ),
    [locale],
  )

  const formatDate = useCallback(
    (isoDate: string) => {
      const parsed = new Date(`${isoDate}T00:00:00Z`)
      if (Number.isNaN(parsed.getTime())) return isoDate
      return (locale === 'en' ? enDateFormatter : kaDateFormatter).format(parsed)
    },
    [locale],
  )

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        t,
        localized,
        cityName,
        amenityName,
        roomTypeName,
        bookingStatusName,
        hotelStatusName,
        formatDate,
      }}
    >
      {children}
    </I18nContext.Provider>
  )
}
