import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'

import BookingForm, { type BookingDates } from '../components/BookingForm'
import PhotoGallery from '../components/PhotoGallery'
import RoomAvailabilityCalendar from '../components/RoomAvailabilityCalendar'
import { DetailPageSkeleton } from '../components/SkeletonCards'
import { getJson } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { useI18n } from '../lib/i18nContext'
import type { Room, RoomDetail } from '../types/api'

function readDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ''

  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return ''

  return date.toISOString().slice(0, 10) === value ? value : ''
}

function RoomDetails({ id }: { id: string }) {
  const { user, loading: authLoading } = useAuth()
  const { t, localized, cityName, amenityName, roomTypeName } = useI18n()
  const [searchParams] = useSearchParams()
  const [room, setRoom] = useState<RoomDetail | null>(null)
  const [ownedHotelIds, setOwnedHotelIds] = useState<number[] | null>(null)
  const [errorCode, setErrorCode] = useState<'not_found' | 'failed' | ''>('')
  const [bookingCreated, setBookingCreated] = useState(false)
  const [rangeError, setRangeError] = useState('')
  const [checkingRange, setCheckingRange] = useState(false)
  const rangeRequest = useRef<AbortController | null>(null)
  const [dates, setDates] = useState<BookingDates>(() => ({
    check_in: readDate(searchParams.get('check_in')),
    check_out: readDate(searchParams.get('check_out')),
  }))

  useEffect(() => {
    const controller = new AbortController()

    getJson<RoomDetail>(`/api/rooms/${encodeURIComponent(id)}/`, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRoom(data)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setErrorCode(error instanceof Error && error.message === 'HTTP 404' ? 'not_found' : 'failed')
      })

    return () => {
      controller.abort()
      rangeRequest.current?.abort()
    }
  }, [id])

  useEffect(() => {
    if (authLoading || !user) return

    const controller = new AbortController()
    getJson<{ id: number }[]>('/api/my/hotels/', controller.signal)
      .then((hotels) => {
        if (!controller.signal.aborted) setOwnedHotelIds(hotels.map(({ id }) => id))
      })
      .catch(() => {
        if (!controller.signal.aborted) setOwnedHotelIds([])
      })

    return () => controller.abort()
  }, [authLoading, user])

  const effectiveOwnedHotelIds = user ? ownedHotelIds : []
  const isOwnRoom = room !== null && (effectiveOwnedHotelIds?.includes(room.hotel) ?? false)
  const checkingOwnership = authLoading || (user !== null && ownedHotelIds === null)

  async function selectDate(date: string) {
    if (!room || isOwnRoom || checkingOwnership || bookingCreated || rangeRequest.current) return

    setRangeError('')
    if (!dates.check_in || dates.check_out || date <= dates.check_in) {
      setDates({ check_in: date, check_out: '' })
      return
    }

    const controller = new AbortController()
    rangeRequest.current = controller
    setCheckingRange(true)
    const query = new URLSearchParams({
      hotel: String(room.hotel),
      check_in: dates.check_in,
      check_out: date,
    })

    try {
      const available = await getJson<Room[]>(
        `/api/rooms/?${query}`,
        controller.signal,
      )
      if (controller.signal.aborted) return

      if (available.some((candidate) => candidate.id === room.id)) {
        setDates({ check_in: dates.check_in, check_out: date })
      } else {
        setRangeError(
          t(
            'არჩეულ პერიოდში დაკავებული ღამეა. სცადეთ სხვა გასვლის თარიღი.',
            'Selected range includes a booked night. Try an earlier check-out date.',
          ),
        )
      }
    } catch {
      if (!controller.signal.aborted) {
        setRangeError(t('პერიოდის შემოწმება ვერ მოხერხდა. სცადეთ ხელახლა.', 'Could not verify date range. Please try again.'))
      }
    } finally {
      if (rangeRequest.current === controller) {
        rangeRequest.current = null
        setCheckingRange(false)
      }
    }
  }

  function changeDate(field: keyof BookingDates, value: string) {
    rangeRequest.current?.abort()
    rangeRequest.current = null
    setCheckingRange(false)
    setRangeError('')
    setDates((current) => ({ ...current, [field]: value }))
  }

  return (
    <main className="mx-auto max-w-7xl space-y-5 px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/rooms" className="text-sm font-medium text-brand hover:underline">
        {t('← ნომრების სია', '← All rooms')}
      </Link>

      {errorCode === 'not_found' && <p role="alert">{t('ნომერი ვერ მოიძებნა.', 'Room not found.')}</p>}
      {errorCode === 'failed' && <p role="alert">{t('ნომრის ჩატვირთვა ვერ მოხერხდა.', 'Failed to load room.')}</p>}
      {!errorCode && !room && <DetailPageSkeleton label={t('ნომერი იტვირთება…', 'Loading room…')} />}

      {room && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-brand">
                <Link to={`/hotels/${room.hotel}`} className="hover:underline">{localized(room.hotel_name, room.hotel_name_en)}</Link>
                {' · '}{cityName(room.city.name)}
              </p>
              <h1 className="d-title">{localized(room.name, room.name_en)}</h1>
              <p className="text-sm text-stone-700">
                {roomTypeName(room.room_type, room.room_type_display)} · {room.capacity} {t('სტუმარი', room.capacity === 1 ? 'guest' : 'guests')}
              </p>
            </div>
            <p className="text-xl font-semibold tabular-nums">
              {room.price_per_night} ₾ <span className="text-sm font-normal text-stone-600">{t('/ ღამე', '/ night')}</span>
            </p>
          </header>

          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-5">
              <div className="overflow-hidden rounded-xl border border-surface-border bg-surface">
                <PhotoGallery name={localized(room.name, room.name_en)} cover={room.photo} photos={room.gallery} />
              </div>
              <section className="d-panel space-y-3">
                <h2 className="text-xl font-semibold">{t('ნომრის შესახებ', 'About this room')}</h2>
                <p className="whitespace-pre-line leading-relaxed text-stone-700">{localized(room.description, room.description_en)}</p>
                {room.amenities.length > 0 && (
                  <div className="space-y-2 border-t border-surface-border pt-3">
                    <h3 className="text-sm font-semibold">{t('სასტუმროს კეთილმოწყობა', 'Hotel amenities')}</h3>
                    <ul className="flex flex-wrap gap-2">
                      {room.amenities.map((amenity) => (
                        <li key={amenity.id} className="rounded-md bg-soft px-2.5 py-1 text-xs font-medium text-brand">
                          {amenityName(amenity.slug, amenity.name)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {!checkingOwnership && !isOwnRoom && (
                  <a href="#booking" className="d-button lg:hidden">{t('თარიღების არჩევა', 'Select dates')}</a>
                )}
              </section>
            </div>

            <div id="booking" className="min-w-0 scroll-mt-6 space-y-4">
              <RoomAvailabilityCalendar
                roomId={room.id}
                bookingCreated={bookingCreated}
                readOnly={isOwnRoom || checkingOwnership}
                checkIn={dates.check_in}
                checkOut={dates.check_out}
                checkingRange={checkingRange}
                onSelectDate={(date) => void selectDate(date)}
              />
              {rangeError && <p role="alert" className="d-notice text-red-700">{rangeError}</p>}

              {checkingOwnership ? (
                <p role="status" className="d-panel">{t('დაჯავშნის ფორმა იტვირთება…', 'Loading booking form…')}</p>
              ) : isOwnRoom ? (
                <section className="d-panel space-y-2">
                  <h2 className="text-xl font-semibold">{t('ეს ნომერი თქვენს სასტუმროს ეკუთვნის', 'This room belongs to your hotel')}</h2>
                  <p>{t('საკუთარ სასტუმროში ნომერს ვერ დაჯავშნით.', 'Owners cannot book rooms in their own properties.')}</p>
                  <Link to="/profile?tab=hotels" className="d-button d-secondary">{t('ჩემი სასტუმროები', 'My hotels')}</Link>
                </section>
              ) : (
                <BookingForm
                  roomId={room.id}
                  pricePerNight={room.price_per_night}
                  dates={dates}
                  onDateChange={changeDate}
                  onBookingCreated={() => setBookingCreated(true)}
                />
              )}
            </div>
          </div>
        </>
      )}
    </main>
  )
}

export default function RoomDetailPage() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()

  return id
    ? <RoomDetails key={`${id}:${searchParams}`} id={id} />
    : null
}
