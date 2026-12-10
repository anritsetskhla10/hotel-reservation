import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'

import { postWithCsrf } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { calculateTotal, countNights } from '../lib/bookingPricing'
import { useI18n } from '../lib/i18nContext'

export type BookingDates = {
  check_in: string
  check_out: string
}

type BookingFormProps = {
  roomId: number
  pricePerNight: string
  dates: BookingDates
  onDateChange: (field: keyof BookingDates, value: string) => void
  onBookingCreated: () => void
}

type CreatedBooking = {
  id: number
  total_price: string
  status_display: string
}

export default function BookingForm({
  roomId,
  pricePerNight,
  dates,
  onDateChange,
  onBookingCreated,
}: BookingFormProps) {
  const { user } = useAuth()
  const { t, bookingStatusName } = useI18n()
  const [booking, setBooking] = useState<CreatedBooking | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [error, setError] = useState('')
  const nights = countNights(dates)
  const total = nights > 0 ? calculateTotal(pricePerNight, nights) : null
  const defaultContactName = user
    ? `${user.first_name} ${user.last_name}`.trim() || user.username
    : ''
  const defaultContactPhone = user?.phone ?? ''

  const fields = [
    { name: 'contact_name', label: t('საკონტაქტო სახელი და გვარი', 'Contact full name'), type: 'text', maxLength: 200 },
    { name: 'contact_phone', label: t('ტელეფონი', 'Phone'), type: 'tel', maxLength: 20 },
    { name: 'check_in', label: t('შესვლის თარიღი', 'Check-in date'), type: 'date' },
    { name: 'check_out', label: t('გასვლის თარიღი', 'Check-out date'), type: 'date' },
  ] as const

  const roomQuery = new URLSearchParams()
  if (dates.check_in) roomQuery.set('check_in', dates.check_in)
  if (dates.check_out) roomQuery.set('check_out', dates.check_out)

  const returnPath = roomQuery.size > 0
    ? `/rooms/${roomId}?${roomQuery}`
    : `/rooms/${roomId}`
  const loginPath = `/login?${new URLSearchParams({ next: returnPath })}`

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const data = new FormData(event.currentTarget)
    setNeedsLogin(false)
    setError('')

    if (nights === 0) {
      setError(t('გასვლის თარიღი შესვლაზე გვიან უნდა იყოს.', 'Check-out date must be after check-in.'))
      return
    }

    setSubmitting(true)

    try {
      const response = await postWithCsrf('/api/bookings/', {
        room: roomId,
        contact_name: data.get('contact_name'),
        contact_phone: data.get('contact_phone'),
        check_in: dates.check_in,
        check_out: dates.check_out,
      })

      if (response.status === 401 || response.status === 403) {
        const denial: { code?: string; detail?: string } | null =
          await response.json().catch(() => null)

        if (denial?.code === 'own_hotel_booking' && denial.detail) {
          setError(denial.detail)
          return
        }

        setNeedsLogin(true)
        setError(t('დაჯავშნისთვის შედით ანგარიშში.', 'Please sign in to submit a booking request.'))
        return
      }

      if (response.status === 400) {
        const errors: string[] | Record<string, string | string[]> | null =
          await response.json().catch(() => null)
        const message = errors && Object.values(errors).flat()[0]

        setError(message || t('შეამოწმეთ დაჯავშნის მონაცემები.', 'Please check your booking details.'))
        return
      }

      if (!response.ok) {
        setError(t('ჯავშნის შექმნა ვერ მოხერხდა. სცადეთ ხელახლა.', 'Could not create booking. Please try again.'))
        return
      }

      const createdBooking: CreatedBooking = await response.json()
      setBooking(createdBooking)
      onBookingCreated()
    } catch {
      setError(t('სერვერთან დაკავშირება ვერ მოხერხდა.', 'Could not reach the server.'))
    } finally {
      setSubmitting(false)
    }
  }

  if (booking) {
    return (
      <div role="status" className="space-y-2 rounded-2xl border border-brand/40 bg-surface p-5">
        <p>
          {t(
            `მოთხოვნა #${booking.id} გაიგზავნა. სტატუსი: ${booking.status_display}. ჯამი ${booking.total_price} ₾.`,
            `Request #${booking.id} sent. Status: ${bookingStatusName('pending', booking.status_display)}. Total ${booking.total_price} ₾.`,
          )}
        </p>
        <Link to="/profile?tab=bookings" className="font-medium text-brand underline">
          {t('ჯავშნის ნახვა პროფილში', 'View booking in Profile')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="d-panel space-y-4">
      <h2 className="text-xl font-semibold">{t('ნომრის დაჯავშნა', 'Book this room')}</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const { name, label, type } = field
          const isDate = name === 'check_in' || name === 'check_out'
          const defaultValue = name === 'contact_name'
            ? defaultContactName
            : name === 'contact_phone'
              ? defaultContactPhone
              : undefined

          return (
            <label key={`${name}:${user?.id ?? 'guest'}`} className="block space-y-1 text-sm">
              <span>{label}</span>
              <input
                name={name}
                type={type}
                maxLength={'maxLength' in field ? field.maxLength : undefined}
                defaultValue={isDate ? undefined : defaultValue}
                value={isDate ? dates[name] : undefined}
                onChange={(event) => {
                  if (isDate) onDateChange(name, event.currentTarget.value)
                }}
                required
                disabled={submitting}
                className="d-control"
              />
            </label>
          )
        })}
      </div>

      <section className="space-y-2 rounded-xl bg-soft p-4" aria-live="polite">
        <h3 className="font-semibold">{t('ფასის შეჯამება', 'Price summary')}</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt>{t('ღამის ფასი', 'Nightly rate')}</dt>
            <dd className="tabular-nums">{pricePerNight} ₾</dd>
          </div>
          {total !== null && (
            <>
              <div className="flex justify-between gap-3">
                <dt>{t('ღამეების რაოდენობა', 'Nights')}</dt>
                <dd className="tabular-nums">{nights}</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-stone-200 pt-2 font-semibold">
                <dt>{t('სავარაუდო ჯამი', 'Estimated total')}</dt>
                <dd className="tabular-nums">{total} ₾</dd>
              </div>
            </>
          )}
        </dl>
        {total === null && (
          <p className="text-sm text-stone-600">
            {t('ჯამის სანახავად აირჩიეთ შესვლისა და გასვლის თარიღები.', 'Select check-in and check-out dates to see the total.')}
          </p>
        )}
      </section>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      {needsLogin && (
        <Link to={loginPath} className="block text-brand underline">
          {t('შესვლა და დაჯავშნის გაგრძელება', 'Sign in to continue booking')}
        </Link>
      )}

      <button type="submit" disabled={submitting} className="d-button w-full">
        {submitting ? t('ჯავშანი იგზავნება…', 'Sending request…') : t('დაჯავშნა', 'Request booking')}
      </button>
    </form>
  )
}
