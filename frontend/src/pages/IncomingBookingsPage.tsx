import { useEffect, useState } from 'react'

import BookingCard from '../components/BookingCard'
import { getJson, postWithCsrf } from '../lib/api'
import { todayInTbilisi } from '../lib/bookingDates'
import { useI18n } from '../lib/i18nContext'
import type { Booking } from '../types/api'

type OwnerHotelOption = {
  id: number
  name: string
}

const statusFilters = [
  ['', 'ყველა', 'All'],
  ['pending', 'მოლოდინში', 'Pending'],
  ['confirmed', 'დადასტურებული', 'Confirmed'],
  ['rejected', 'უარყოფილი', 'Rejected'],
  ['cancelled', 'გაუქმებული', 'Cancelled'],
] as const

export default function IncomingBookingsPage() {
  const { locale, t, bookingStatusName } = useI18n()
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [hotels, setHotels] = useState<OwnerHotelOption[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [hotelFilter, setHotelFilter] = useState('')
  const [loadFailed, setLoadFailed] = useState(false)
  const [decisionError, setDecisionError] = useState('')
  const [notice, setNotice] = useState('')
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [errorId, setErrorId] = useState<number | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getJson<OwnerHotelOption[]>('/api/my/hotels/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setHotels(data)
      })
      .catch(() => { /* სასტუმროების ფილტრი არასავალდებულოა */ })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (statusFilter) params.set('status', statusFilter)
    if (hotelFilter) params.set('hotel', hotelFilter)
    const path = params.size > 0
      ? `/api/bookings/incoming/?${params}`
      : '/api/bookings/incoming/'

    getJson<Booking[]>(path, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setLoadFailed(false)
          setBookings(data)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true)
      })
    return () => controller.abort()
  }, [statusFilter, hotelFilter])

  async function decide(id: number, action: 'confirm' | 'reject') {
    if (updatingId !== null) return
    setUpdatingId(id)
    setErrorId(id)
    setDecisionError('')
    setNotice('')

    try {
      const response = await postWithCsrf(`/api/bookings/${id}/${action}/`, {})
      if (response.status === 409) {
        const data: { detail?: string } | null = await response.json().catch(() => null)
        setDecisionError(data?.detail || t('მოთხოვნის სტატუსი შეიცვალა. განაახლეთ გვერდი.', 'Booking status has changed. Please refresh.'))
        return
      }
      if (!response.ok) throw new Error('Booking decision failed')

      const updated: Booking = await response.json()
      setBookings((current) => {
        if (!current) return []
        const mapped = current.map((booking) => booking.id === id ? updated : booking)
        return statusFilter ? mapped.filter((booking) => booking.status === statusFilter) : mapped
      })
      const statusText = bookingStatusName(updated.status, updated.status_display)
      setNotice(t(`მოთხოვნა #${id} — ${statusText}.`, `Request #${id} — ${statusText}.`))
    } catch {
      setDecisionError(t('გადაწყვეტილება ვერ შეინახა. სცადეთ ხელახლა.', 'Could not save decision. Please try again.'))
    } finally {
      setUpdatingId(null)
    }
  }

  const today = todayInTbilisi()
  const ordered = bookings?.toSorted((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))

  return (
    <section className="space-y-4">
      <h1 className="d-title">{t('შემოსული მოთხოვნები', 'Incoming requests')}</h1>

      <div className="d-panel flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('სტატუსის ფილტრი', 'Status filter')}>
          {statusFilters.map(([key, labelKa, labelEn]) => (
            <button
              key={key}
              type="button"
              aria-pressed={statusFilter === key}
              disabled={updatingId !== null}
              onClick={() => {
                setBookings(null)
                setNotice('')
                setDecisionError('')
                setStatusFilter(key)
              }}
              className="d-button d-secondary aria-pressed:border-brand aria-pressed:bg-soft"
            >
              {t(labelKa, labelEn)}
            </button>
          ))}
        </div>

        {hotels.length > 1 && (
          <label className="block w-full space-y-1 text-sm font-medium sm:w-52">
            <span>{t('სასტუმრო', 'Hotel')}</span>
            <select
              className="d-control font-normal"
              value={hotelFilter}
              disabled={updatingId !== null}
              onChange={(event) => {
                setBookings(null)
                setNotice('')
                setDecisionError('')
                setHotelFilter(event.target.value)
              }}
            >
              <option value="">{t('ყველა სასტუმრო', 'All hotels')}</option>
              {hotels.map((hotel) => (
                <option key={hotel.id} value={hotel.id}>{hotel.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {loadFailed && <p role="alert" className="d-panel">{t('მოთხოვნების ჩატვირთვა ვერ მოხერხდა.', 'Could not load requests.')}</p>}
      {!loadFailed && !bookings && <p role="status" className="d-panel">{t('მოთხოვნები იტვირთება…', 'Loading requests…')}</p>}
      {bookings?.length === 0 && (
        <p className="d-panel text-stone-600">
          {statusFilter || hotelFilter
            ? t('არჩეული ფილტრით მოთხოვნები ვერ მოიძებნა.', 'No requests match the selected filter.')
            : t('შემოსული მოთხოვნები ჯერ არ გაქვს.', 'You have no incoming requests yet.')}
        </p>
      )}
      {notice && <p role="status" className="d-notice">{notice}</p>}

      {ordered?.map((booking) => {
        const isExpiredPending = booking.status === 'pending' && booking.check_in < today
        return (
          <BookingCard key={booking.id} booking={booking}>
            <p className="text-sm">{t('სტუმარი', 'Guest')} · <strong>{booking.contact_name}</strong></p>
            {isExpiredPending && (
              <p className="d-notice text-amber-900 dark:text-amber-300">
                {t('შესვლის თარიღი უკვე გასულია — დადასტურება შეუძლებელია.', 'Check-in date has passed — this request can no longer be confirmed.')}
              </p>
            )}
            {errorId === booking.id && decisionError && (
              <p role="alert" className="text-sm text-red-700">{decisionError}</p>
            )}
            {booking.status === 'confirmed' && (
              <div>
                <a
                  href={`/api/bookings/${booking.id}/voucher/?lang=${locale}`}
                  download={`darchi-booking-${booking.id}.pdf`}
                  className="d-button d-secondary"
                >
                  {t('PDF ქვითარი', 'Download PDF voucher')}
                </a>
              </div>
            )}
            {booking.status === 'pending' && (
              <div className="flex flex-wrap gap-2">
                {!isExpiredPending && (
                  <button type="button" disabled={updatingId !== null} className="d-button"
                    onClick={() => void decide(booking.id, 'confirm')}>
                    {updatingId === booking.id ? t('მუშავდება…', 'Processing…') : t('დადასტურება', 'Confirm')}
                  </button>
                )}
                <button type="button" disabled={updatingId !== null} className="d-button d-secondary"
                  onClick={() => void decide(booking.id, 'reject')}>
                  {t('უარყოფა', 'Reject')}
                </button>
              </div>
            )}
          </BookingCard>
        )
      })}
    </section>
  )
}
