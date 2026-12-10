import { Link, useSearchParams } from 'react-router'

import { useI18n } from '../lib/i18nContext'
import type { Room } from '../types/api'

export default function RoomCard({ room }: { room: Room }) {
  const { t, localized, cityName, amenityName, roomTypeName } = useI18n()
  const [searchParams] = useSearchParams()
  const displayHotelName = localized(room.hotel_name, room.hotel_name_en)
  const displayRoomName = localized(room.name, room.name_en)
  const dateParams = new URLSearchParams()
  const checkIn = searchParams.get('check_in')
  const checkOut = searchParams.get('check_out')
  if (checkIn) dateParams.set('check_in', checkIn)
  if (checkOut) dateParams.set('check_out', checkOut)
  const detailPath = dateParams.size > 0
    ? `/rooms/${room.id}?${dateParams}`
    : `/rooms/${room.id}`

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-surface-border bg-surface">
      <div className="aspect-4/3 shrink-0 overflow-hidden bg-soft">
        {room.photo ? (
          <img src={room.photo} alt={displayRoomName} loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-sm text-stone-600">
            {t('ფოტო არ არის', 'No photo')}
          </div>
        )}
      </div>
      <div className="space-y-2 wrap-break-word p-4 sm:p-5">
        <p className="text-sm text-brand">{displayHotelName} · {cityName(room.city.name)}</p>
        <h2 className="text-lg font-semibold leading-snug">{displayRoomName}</h2>
        <p className="text-sm text-stone-600">
          {roomTypeName(room.room_type, room.room_type_display)} · {room.capacity} {t('სტუმარი', room.capacity === 1 ? 'guest' : 'guests')}
        </p>
        {room.amenities.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 pt-1" aria-label={t('კეთილმოწყობა', 'Amenities')}>
            {room.amenities.slice(0, 3).map((amenity) => (
              <li key={amenity.id} className="rounded-md bg-soft px-2 py-0.5 text-xs text-stone-700">
                {amenityName(amenity.slug, amenity.name)}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-auto grid shrink-0 grid-cols-2 items-center gap-2 border-t border-surface-border bg-canvas p-3 sm:px-4">
        <p className="min-w-0 leading-tight tabular-nums">
          <span className="block wrap-break-word text-sm font-semibold">{room.price_per_night} ₾</span>
          <span className="text-xs text-stone-600">{t('ღამეში', 'per night')}</span>
        </p>
        <Link to={detailPath}
          className="grid h-11 min-w-0 place-items-center rounded-md bg-brand px-1 text-center text-xs font-semibold text-white hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          {t('დეტალების ნახვა', 'View details')}
        </Link>
      </div>
    </article>
  )
}
