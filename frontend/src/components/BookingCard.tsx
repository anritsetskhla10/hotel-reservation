import type { ReactNode } from 'react'

import { useI18n } from '../lib/i18nContext'
import type { Booking } from '../types/api'

const statusStyles: Record<Booking['status'], string> = {
  confirmed: 'bg-soft text-brand',
  pending: 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300',
  rejected: 'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300',
  cancelled: 'bg-stone-100 text-stone-700',
}

export default function BookingCard({ booking, children }: { booking: Booking; children?: ReactNode }) {
  const { t, localized, cityName, bookingStatusName, formatDate } = useI18n()
  const photo = booking.hotel_photo ?? booking.room_photo
  const displayHotelName = localized(booking.hotel_name, booking.hotel_name_en)
  const displayRoomName = localized(booking.room_name, booking.room_name_en)

  return (
    <article className="d-panel space-y-3">
      <div className={photo ? 'grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-4' : ''}>
        {photo && <img src={photo} alt="" loading="lazy" className="aspect-square w-full rounded-lg object-cover sm:aspect-4/3" />}
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-start justify-between gap-1.5">
            <h3 className="wrap-break-word text-lg font-semibold">{displayHotelName}</h3>
            <span className={`rounded-md px-2 py-1 text-xs font-semibold ${statusStyles[booking.status]}`}>
              {bookingStatusName(booking.status, booking.status_display)}
            </span>
          </div>
          <p className="text-sm text-stone-600">{cityName(booking.city.name)} · {displayRoomName}</p>
          <p className="text-sm font-medium">
            {formatDate(booking.check_in)} – {formatDate(booking.check_out)}
          </p>
          <p className="text-sm font-semibold tabular-nums">{booking.total_price} ₾</p>
        </div>
      </div>
      <details className="border-t border-surface-border pt-2">
        <summary className="w-fit cursor-pointer rounded-sm py-2 text-sm font-semibold text-brand">
          {t('ჯავშნის დეტალები', 'Booking details')}
        </summary>
        <dl className="grid gap-3 pt-2 text-sm sm:grid-cols-2">
          <div><dt className="text-stone-600">{t('ღამის ფასი', 'Nightly rate')}</dt><dd>{booking.price_per_night} ₾</dd></div>
          <div><dt className="text-stone-600">{t('საკონტაქტო პირი', 'Contact person')}</dt><dd className="wrap-break-word">{booking.contact_name}</dd></div>
          <div><dt className="text-stone-600">{t('ტელეფონი', 'Phone')}</dt><dd>{booking.contact_phone}</dd></div>
        </dl>
      </details>
      {children}
    </article>
  )
}
