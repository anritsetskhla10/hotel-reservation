import { useEffect, useState } from 'react'

import { getJson } from '../lib/api'
import { useI18n } from '../lib/i18nContext'

type Availability = {
  today: string
  booked_dates: string[]
}

type Month = {
  year: number
  month: number
}

type CalendarProps = {
  roomId: number
  bookingCreated: boolean
  readOnly?: boolean
  checkIn: string
  checkOut: string
  checkingRange: boolean
  onSelectDate: (date: string) => void
}

type CalendarDaysProps = CalendarProps & {
  start: string
  end: string
}

const weekdaysKa = ['ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ', 'კვი']
const weekdaysEn = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const checkInStyle = 'bg-emerald-800 text-white'
const checkOutStyle = 'bg-indigo-700 text-white'

const monthFormatterKa = new Intl.DateTimeFormat('ka-GE', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

const monthFormatterEn = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

function currentMonth(): Month {
  const parts = new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'numeric',
    timeZone: 'Asia/Tbilisi',
  }).formatToParts(new Date())

  return {
    year: Number(parts.find((part) => part.type === 'year')?.value),
    month: Number(parts.find((part) => part.type === 'month')?.value) - 1,
  }
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

function CalendarDays({
  roomId,
  start,
  end,
  bookingCreated,
  readOnly = false,
  checkIn,
  checkOut,
  checkingRange,
  onSelectDate,
}: CalendarDaysProps) {
  const { locale, t } = useI18n()
  const [availability, setAvailability] = useState<Availability | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const query = new URLSearchParams({ start, end })

    getJson<Availability>(
      `/api/rooms/${roomId}/availability/?${query}`,
      controller.signal,
    )
      .then((data) => {
        if (!controller.signal.aborted) setAvailability(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('load-failed')
        }
      })

    return () => controller.abort()
  }, [roomId, start, end])

  if (error) {
    return (
      <p role="alert" className="text-red-700">
        {t('ხელმისაწვდომობის ჩატვირთვა ვერ მოხერხდა.', 'Failed to load availability.')}
      </p>
    )
  }
  if (!availability) return <p role="status">{t('კალენდარი იტვირთება…', 'Loading calendar…')}</p>

  const weekdays = locale === 'en' ? weekdaysEn : weekdaysKa
  const firstDay = new Date(`${start}T00:00:00Z`)
  const offset = (firstDay.getUTCDay() + 6) % 7
  const year = firstDay.getUTCFullYear()
  const month = firstDay.getUTCMonth()
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const bookedDates = new Set(availability.booked_dates)
  const canSelect = !bookingCreated && !readOnly

  return (
    <div className="grid grid-cols-7 gap-1 text-center text-xs sm:text-sm">
      {weekdays.map((day) => (
        <div key={day} className="py-2 font-medium text-stone-600">
          {day}
        </div>
      ))}

      {Array.from({ length: offset }, (_, index) => (
        <div key={`empty-${index}`} aria-hidden="true" />
      ))}

      {Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1
        const date = dateKey(new Date(Date.UTC(year, month, day)))
        const isPast = date < availability.today
        const isBooked = bookedDates.has(date)
        const selectingCheckout = Boolean(checkIn && !checkOut)
        const isCheckoutCandidate = selectingCheckout && date > checkIn
        const isCheckIn = canSelect && !isPast && date === checkIn
        const isCheckOut = canSelect && !isPast && date === checkOut && !isCheckIn
        const endpoint = isCheckIn
          ? t('შესვლა', 'In')
          : isCheckOut
            ? t('გასვლა', 'Out')
            : ''
        const inRange = canSelect && Boolean(
          checkIn && checkOut && date > checkIn && date < checkOut,
        )
        const color = isCheckIn
          ? checkInStyle
          : isCheckOut
            ? checkOutStyle
            : inRange
              ? 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900/70 dark:text-emerald-100'
              : isBooked
                ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
        const dayContent = (
          <span className="flex flex-col items-center leading-tight">
            {day}
            {endpoint && <span className="text-[9px] font-semibold sm:text-xs">{endpoint}</span>}
          </span>
        )

        if (!isPast && canSelect && (isCheckoutCandidate || !isBooked)) {
          return (
            <button
              key={date}
              type="button"
              aria-label={endpoint
                ? `${date} — ${t('არჩეული თარიღი', 'Selected date')}, ${endpoint}`
                : `${date} — ${isCheckoutCandidate ? t('გასვლის თარიღად არჩევა', 'Select as check-out') : t('შესვლის თარიღად არჩევა', 'Select as check-in')}${isBooked ? t(', ღამე დაკავებულია', ', night booked') : ''}`}
              aria-pressed={Boolean(endpoint)}
              disabled={checkingRange}
              onClick={() => onSelectDate(date)}
              className={`min-h-11 rounded-md hover:ring-2 hover:ring-brand focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-60 ${color}`}
            >
              {dayContent}
            </button>
          )
        }

        const status = isPast
          ? { label: t('გასული დღე', 'Past day'), color: 'bg-stone-100 text-stone-600' }
          : endpoint
            ? { label: t('არჩეული თარიღი', 'Selected date'), color }
            : isBooked
              ? { label: t('დაკავებულია', 'Booked'), color: 'bg-red-100 text-red-800 line-through dark:bg-red-950/60 dark:text-red-300' }
              : { label: t('თავისუფალია', 'Available'), color: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200' }

        return (
          <div
            key={date}
            className={`grid min-h-11 place-items-center rounded-md ${status.color}`}
          >
            {dayContent}
            <span className="sr-only"> — {status.label}</span>
          </div>
        )
      })}
    </div>
  )
}

export default function RoomAvailabilityCalendar({
  roomId,
  bookingCreated,
  readOnly = false,
  checkIn,
  checkOut,
  checkingRange,
  onSelectDate,
}: CalendarProps) {
  const { locale, t } = useI18n()
  const [{ year, month }, setMonth] = useState(() => {
    if (!checkIn) return currentMonth()
    const initial = new Date(`${checkIn}T00:00:00Z`)
    return { year: initial.getUTCFullYear(), month: initial.getUTCMonth() }
  })
  const firstDay = new Date(Date.UTC(year, month, 1))
  const start = dateKey(firstDay)
  const end = dateKey(new Date(Date.UTC(year, month + 1, 1)))
  const monthFormatter = locale === 'en' ? monthFormatterEn : monthFormatterKa

  function moveMonth(direction: number) {
    setMonth((current) => {
      const next = new Date(Date.UTC(current.year, current.month + direction, 1))

      return {
        year: next.getUTCFullYear(),
        month: next.getUTCMonth(),
      }
    })
  }

  return (
    <section className="d-panel space-y-4">
      <h2 className="text-xl font-semibold">{t('თავისუფალი ღამეები', 'Available nights')}</h2>

      {!bookingCreated && !readOnly && (
        <dl className="grid grid-cols-2 gap-2 text-sm" aria-live="polite">
          <div className={`rounded-lg px-2 py-2 sm:px-3 ${checkIn ? checkInStyle : 'bg-stone-100 text-stone-700'}`}>
            <dt className="font-semibold">{t('შესვლა', 'Check-in')}</dt>
            <dd>{checkIn || t('აირჩიეთ თარიღი', 'Select date')}</dd>
          </div>
          <div className={`rounded-lg px-2 py-2 sm:px-3 ${checkOut ? checkOutStyle : 'bg-stone-100 text-stone-700'}`}>
            <dt className="font-semibold">{t('გასვლა', 'Check-out')}</dt>
            <dd>{checkOut || t('აირჩიეთ თარიღი', 'Select date')}</dd>
          </div>
        </dl>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={t('წინა თვე', 'Previous month')}
          onClick={() => moveMonth(-1)}
          className="d-button d-secondary min-w-11"
        >
          ‹
        </button>

        <p aria-live="polite" className="font-medium">
          {monthFormatter.format(firstDay)}
        </p>

        <button
          type="button"
          aria-label={t('შემდეგი თვე', 'Next month')}
          onClick={() => moveMonth(1)}
          className="d-button d-secondary min-w-11"
        >
          ›
        </button>
      </div>

      <CalendarDays
        key={`${roomId}:${start}:${bookingCreated}`}
        roomId={roomId}
        start={start}
        end={end}
        bookingCreated={bookingCreated}
        readOnly={readOnly}
        checkIn={checkIn}
        checkOut={checkOut}
        checkingRange={checkingRange}
        onSelectDate={onSelectDate}
      />

      <ul aria-label={t('კალენდრის ფერების მნიშვნელობა', 'Calendar legend')} className="flex flex-wrap gap-2 text-xs sm:text-sm">
        {!bookingCreated && !readOnly && (
          <>
            <li className={`rounded-md px-2 py-1 ${checkInStyle}`}>{t('შესვლის დღე', 'Check-in')}</li>
            <li className={`rounded-md px-2 py-1 ${checkOutStyle}`}>{t('გასვლის დღე', 'Check-out')}</li>
          </>
        )}
        <li className="rounded-md bg-emerald-100 px-2 py-1 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          {t('თავისუფალია', 'Available')}
        </li>
        <li className="rounded-md bg-red-100 px-2 py-1 text-red-800 dark:bg-red-950/60 dark:text-red-300">
          {t('დაკავებულია', 'Booked')}
        </li>
        <li className="rounded-md bg-stone-100 px-2 py-1 text-stone-600">
          {t('გასული დღე', 'Past')}
        </li>
      </ul>

      {!bookingCreated && !readOnly && (
        <p role="status" className="text-sm text-stone-600">
          {checkingRange
            ? t('არჩეული პერიოდი მოწმდება…', 'Checking selected dates…')
            : !checkIn
              ? t('აირჩიეთ შესვლის თარიღი.', 'Select a check-in date.')
              : !checkOut
                ? t('აირჩიეთ გასვლის თარიღი.', 'Select a check-out date.')
                : t('პერიოდის შესაცვლელად აირჩიეთ ახალი შესვლის თარიღი.', 'Click a new check-in date to change your stay.')}
        </p>
      )}
    </section>
  )
}
