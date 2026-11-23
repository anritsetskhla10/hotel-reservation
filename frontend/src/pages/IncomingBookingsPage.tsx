import { useEffect, useState } from 'react'

import BookingCard from '../components/BookingCard'
import { getJson, postWithCsrf } from '../lib/api'
import { todayInTbilisi } from '../lib/bookingDates'
import type { Booking } from '../types/api'

type OwnerHotelOption = {
  id: number
  name: string
}

const statusFilters = [
  ['', 'ყველა'],
  ['pending', 'მოლოდინში'],
  ['confirmed', 'დადასტურებული'],
  ['rejected', 'უარყოფილი'],
  ['cancelled', 'გაუქმებული'],
] as const

export default function IncomingBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [hotels, setHotels] = useState<OwnerHotelOption[]>([])
  const [statusFilter, setStatusFilter] = useState('')
  const [hotelFilter, setHotelFilter] = useState('')
  const [loadError, setLoadError] = useState('')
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
          setLoadError('')
          setBookings(data)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError('მოთხოვნების ჩატვირთვა ვერ მოხერხდა.')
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
        setDecisionError(data?.detail || 'მოთხოვნის სტატუსი შეიცვალა. განაახლეთ გვერდი.')
        return
      }
      if (!response.ok) throw new Error('Booking decision failed')

      const updated: Booking = await response.json()
      setBookings((current) => {
        if (!current) return []
        const mapped = current.map((booking) => booking.id === id ? updated : booking)
        return statusFilter ? mapped.filter((booking) => booking.status === statusFilter) : mapped
      })
      setNotice(`მოთხოვნა #${id} — ${updated.status_display}.`)
    } catch {
      setDecisionError('გადაწყვეტილება ვერ შეინახა. სცადეთ ხელახლა.')
    } finally {
      setUpdatingId(null)
    }
  }

  const today = todayInTbilisi()
  const ordered = bookings?.toSorted((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))

  return (
    <section className="space-y-4">
      <h1 className="d-title">შემოსული მოთხოვნები</h1>

      <div className="d-panel flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="სტატუსის ფილტრი">
          {statusFilters.map(([key, label]) => (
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
              {label}
            </button>
          ))}
        </div>

        {hotels.length > 1 && (
          <label className="block w-full space-y-1 text-sm font-medium sm:w-52">
            <span>სასტუმრო</span>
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
              <option value="">ყველა სასტუმრო</option>
              {hotels.map((hotel) => (
                <option key={hotel.id} value={hotel.id}>{hotel.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {loadError && <p role="alert" className="d-panel">{loadError}</p>}
      {!loadError && !bookings && <p role="status" className="d-panel">მოთხოვნები იტვირთება…</p>}
      {bookings?.length === 0 && (
        <p className="d-panel text-stone-600">
          {statusFilter || hotelFilter ? 'არჩეული ფილტრით მოთხოვნები ვერ მოიძებნა.' : 'შემოსული მოთხოვნები ჯერ არ გაქვს.'}
        </p>
      )}
      {notice && <p role="status" className="d-notice">{notice}</p>}

      {ordered?.map((booking) => {
        const isExpiredPending = booking.status === 'pending' && booking.check_in < today
        return (
          <BookingCard key={booking.id} booking={booking}>
            <p className="text-sm">სტუმარი · <strong>{booking.contact_name}</strong></p>
            {isExpiredPending && (
              <p className="d-notice text-amber-900">
                შესვლის თარიღი უკვე გასულია — დადასტურება შეუძლებელია.
              </p>
            )}
            {errorId === booking.id && decisionError && (
              <p role="alert" className="text-sm text-red-700">{decisionError}</p>
            )}
            {booking.status === 'pending' && (
              <div className="flex flex-wrap gap-2">
                {!isExpiredPending && (
                  <button type="button" disabled={updatingId !== null} className="d-button"
                    onClick={() => void decide(booking.id, 'confirm')}>
                    {updatingId === booking.id ? 'მუშავდება…' : 'დადასტურება'}
                  </button>
                )}
                <button type="button" disabled={updatingId !== null} className="d-button d-secondary"
                  onClick={() => void decide(booking.id, 'reject')}>
                  უარყოფა
                </button>
              </div>
            )}
          </BookingCard>
        )
      })}
    </section>
  )
}
