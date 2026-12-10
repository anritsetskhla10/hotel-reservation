import { Link, useNavigate } from 'react-router'

import { useAuth } from '../lib/authContext'
import { useI18n } from '../lib/i18nContext'
import type { Hotel } from '../types/api'

export default function HotelCard({ hotel }: { hotel: Hotel }) {
  const navigate = useNavigate()
  const { user, favoriteIds, toggleFavorite } = useAuth()
  const { t, localized, cityName, amenityName } = useI18n()
  const isFavorite = favoriteIds.has(hotel.id)
  const displayName = localized(hotel.name, hotel.name_en)
  const displayAddress = localized(hotel.address, hotel.address_en)
  const displayDescription = localized(hotel.description, hotel.description_en)

  function handleFavoriteClick() {
    if (!user) {
      navigate('/login')
      return
    }
    void toggleFavorite(hotel.id)
  }

  return (
    <article className="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border border-surface-border bg-surface">
      <div className="relative aspect-4/3 shrink-0 overflow-hidden bg-soft">
        {hotel.photo ? (
          <img src={hotel.photo} alt={displayName} loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="grid size-full place-items-center text-sm text-stone-600">
            {t('ფოტო არ არის', 'No photo')}
          </div>
        )}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-pressed={isFavorite}
          aria-label={
            isFavorite
              ? t(`${displayName} — რჩეულებიდან ამოღება`, `Remove ${displayName} from favorites`)
              : t(`${displayName} — რჩეულებში დამატება`, `Add ${displayName} to favorites`)
          }
          className="absolute right-2.5 top-2.5 grid size-10 place-items-center rounded-full bg-surface/95 text-lg shadow-sm ring-1 ring-surface-border hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand"
        >
          <span aria-hidden="true" className={isFavorite ? 'text-rose-500' : 'text-stone-500'}>
            {isFavorite ? '♥' : '♡'}
          </span>
        </button>
      </div>
      <div className="space-y-2 wrap-break-word p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-brand">{cityName(hotel.city.name)}</p>
          {hotel.average_rating !== null && (
            <p className="inline-flex items-center gap-1 rounded-md bg-soft px-2 py-0.5 text-xs font-semibold text-brand tabular-nums">
              <span aria-hidden="true">★</span>
              {hotel.average_rating.toFixed(1)}
              <span className="font-normal text-stone-600">({hotel.reviews_count})</span>
            </p>
          )}
        </div>
        <h2 className="text-lg font-semibold leading-snug">{displayName}</h2>
        <p className="text-sm leading-relaxed text-stone-600">{displayAddress}</p>
        <p className="line-clamp-3 text-sm leading-relaxed text-stone-700">{displayDescription}</p>
        {hotel.amenities.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 pt-1" aria-label={t('კეთილმოწყობა', 'Amenities')}>
            {hotel.amenities.slice(0, 3).map((amenity) => (
              <li key={amenity.id} className="rounded-md bg-soft px-2 py-0.5 text-xs text-stone-700">
                {amenityName(amenity.slug, amenity.name)}
              </li>
            ))}
            {hotel.amenities.length > 3 && (
              <li className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                +{hotel.amenities.length - 3}
              </li>
            )}
          </ul>
        )}
      </div>
      <div className="mt-auto grid shrink-0 grid-cols-2 gap-2 border-t border-surface-border bg-canvas p-3 sm:px-4">
        <Link to={`/hotels/${hotel.id}`}
          className="grid h-11 min-w-0 place-items-center rounded-md border border-stone-300 bg-surface px-1 text-center text-xs font-semibold text-brand hover:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          {t('დეტალები', 'Details')}
        </Link>
        <Link to={`/rooms?hotel=${hotel.id}`}
          className="grid h-11 min-w-0 place-items-center rounded-md bg-brand px-1 text-center text-xs font-semibold text-white hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          {t('ნომრების ნახვა', 'View rooms')}
        </Link>
      </div>
    </article>
  )
}
