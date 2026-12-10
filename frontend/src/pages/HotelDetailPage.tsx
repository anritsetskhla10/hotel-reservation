import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'

import PhotoGallery from '../components/PhotoGallery'
import RoomCard from '../components/RoomCard'
import { CardGridSkeleton, DetailPageSkeleton } from '../components/SkeletonCards'
import { getJson } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { useI18n } from '../lib/i18nContext'
import type { HotelDetail, Review, Room } from '../types/api'

const HotelsMap = lazy(() => import('../components/HotelsMap'))

function HotelDetails({ id }: { id: string }) {
  const navigate = useNavigate()
  const { user, favoriteIds, toggleFavorite } = useAuth()
  const { t, localized, cityName, amenityName, formatDate } = useI18n()
  const [hotel, setHotel] = useState<HotelDetail | null>(null)
  const [errorCode, setErrorCode] = useState<'not_found' | 'failed' | ''>('')
  const [rooms, setRooms] = useState<Room[] | null>(null)
  const [roomsError, setRoomsError] = useState(false)
  const [reviews, setReviews] = useState<Review[] | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const encodedId = encodeURIComponent(id)

    getJson<HotelDetail>(`/api/hotels/${encodedId}/`, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setHotel(data)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setErrorCode(error instanceof Error && error.message === 'HTTP 404' ? 'not_found' : 'failed')
      })

    const filter = new URLSearchParams({ hotel: id })
    getJson<Room[]>(`/api/rooms/?${filter}`, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setRooms(data) })
      .catch(() => { if (!controller.signal.aborted) setRoomsError(true) })

    getJson<Review[]>(`/api/hotels/${encodedId}/reviews/`, controller.signal)
      .then((data) => { if (!controller.signal.aborted) setReviews(data) })
      .catch(() => { if (!controller.signal.aborted) setReviews([]) })

    return () => controller.abort()
  }, [id])

  const isFavorite = hotel !== null && favoriteIds.has(hotel.id)

  function handleFavoriteClick() {
    if (!hotel) return
    if (!user) {
      navigate('/login')
      return
    }
    void toggleFavorite(hotel.id)
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/hotels" className="text-sm font-medium text-brand hover:underline">
        {t('← სასტუმროების სია', '← All hotels')}
      </Link>
      {errorCode === 'not_found' && <p role="alert">{t('სასტუმრო ვერ მოიძებნა.', 'Hotel not found.')}</p>}
      {errorCode === 'failed' && <p role="alert">{t('სასტუმროს ჩატვირთვა ვერ მოხერხდა.', 'Failed to load hotel.')}</p>}
      {!errorCode && !hotel && <DetailPageSkeleton label={t('სასტუმრო იტვირთება…', 'Loading hotel…')} />}
      {hotel && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-brand">{cityName(hotel.city.name)}</p>
                {hotel.average_rating !== null && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-soft px-2.5 py-0.5 text-sm font-semibold text-brand tabular-nums">
                    <span aria-hidden="true">★</span>
                    {hotel.average_rating.toFixed(1)}
                    <span className="font-normal text-stone-600">
                      ({hotel.reviews_count} {t('შეფასება', hotel.reviews_count === 1 ? 'review' : 'reviews')})
                    </span>
                  </span>
                )}
              </div>
              <h1 className="d-title">{localized(hotel.name, hotel.name_en)}</h1>
              <p className="text-stone-600">{localized(hotel.address, hotel.address_en)}</p>
            </div>
            <button
              type="button"
              onClick={handleFavoriteClick}
              aria-pressed={isFavorite}
              className="d-button d-secondary"
            >
              <span aria-hidden="true" className={isFavorite ? 'text-rose-600' : ''}>
                {isFavorite ? '♥' : '♡'}
              </span>
              {isFavorite ? t('რჩეულებშია', 'Saved') : t('რჩეულებში დამატება', 'Save to favorites')}
            </button>
          </header>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="min-w-0 overflow-hidden rounded-xl border border-surface-border bg-surface">
              <PhotoGallery name={localized(hotel.name, hotel.name_en)} cover={hotel.photo} photos={hotel.gallery} />
            </div>
            <section className="d-panel space-y-4">
              <h2 className="text-xl font-semibold">{t('სასტუმროს შესახებ', 'About this hotel')}</h2>
              <p className="whitespace-pre-line leading-relaxed text-stone-700">{localized(hotel.description, hotel.description_en)}</p>
              {hotel.amenities.length > 0 && (
                <div className="space-y-2 border-t border-surface-border pt-3">
                  <h3 className="text-sm font-semibold">{t('კეთილმოწყობა', 'Amenities')}</h3>
                  <ul className="flex flex-wrap gap-2">
                    {hotel.amenities.map((amenity) => (
                      <li key={amenity.id} className="rounded-md bg-soft px-2.5 py-1 text-xs font-medium text-brand">
                        {amenityName(amenity.slug, amenity.name)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <a href="#hotel-rooms" className="d-button">{t('ნომრების ნახვა', 'View rooms')}</a>
            </section>
          </div>

          {hotel.latitude && hotel.longitude && (
            <section aria-labelledby="hotel-location-title" className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="hotel-location-title" className="text-xl font-semibold">
                  {t('მდებარეობა რუკაზე', 'Location on map')}
                </h2>
                <p className="text-sm text-stone-600">
                  {cityName(hotel.city.name)} · {localized(hotel.address, hotel.address_en)}
                </p>
              </div>
              <Suspense fallback={<p role="status" className="d-panel">{t('რუკა იტვირთება…', 'Loading map…')}</p>}>
                <HotelsMap hotels={[hotel]} heightClass="h-72" single />
              </Suspense>
            </section>
          )}

          <section id="hotel-rooms" className="scroll-mt-6 space-y-4" aria-labelledby="hotel-rooms-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="hotel-rooms-title" className="text-2xl font-semibold">{t('ნომრები ამ სასტუმროში', 'Rooms at this hotel')}</h2>
              <Link to={`/rooms?hotel=${hotel.id}`} className="d-button d-secondary">{t('გაფილტვრა თარიღებით', 'Filter by dates')}</Link>
            </div>
            {roomsError && <p role="alert" className="d-panel">{t('ნომრების ჩატვირთვა ვერ მოხერხდა.', 'Failed to load rooms.')}</p>}
            {!roomsError && rooms === null && (
              <CardGridSkeleton
                count={3}
                label={t('ნომრები იტვირთება…', 'Loading rooms…')}
                columnsClass="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
              />
            )}
            {rooms?.length === 0 && <p className="d-panel">{t('ამ სასტუმროში ნომრები ჯერ არ არის გამოქვეყნებული.', 'No rooms published for this hotel yet.')}</p>}
            {rooms && rooms.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {rooms.map((room) => <RoomCard key={room.id} room={room} />)}
              </div>
            )}
          </section>

          <section aria-labelledby="hotel-reviews-title" className="space-y-4 border-t border-surface-border pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="hotel-reviews-title" className="text-2xl font-semibold">{t('სტუმრების შეფასებები', 'Guest reviews')}</h2>
              {hotel.average_rating !== null && (
                <p className="text-sm font-semibold text-brand tabular-nums">
                  ★ {hotel.average_rating.toFixed(1)} / 5 · {hotel.reviews_count} {t('ვერიფიცირებული შეფასება', hotel.reviews_count === 1 ? 'verified review' : 'verified reviews')}
                </p>
              )}
            </div>
            {reviews === null && <p role="status" className="d-panel">{t('შეფასებები იტვირთება…', 'Loading reviews…')}</p>}
            {reviews?.length === 0 && (
              <p className="d-panel text-stone-600">{t('ამ სასტუმროზე შეფასებები ჯერ არ არის.', 'No reviews yet for this hotel.')}</p>
            )}
            {reviews && reviews.length > 0 && (
              <ul className="grid gap-4 md:grid-cols-2">
                {reviews.map((review) => (
                  <li key={review.id} className="d-panel space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{review.author_name}</p>
                      <span className="rounded-md bg-soft px-2 py-0.5 text-xs font-semibold text-brand tabular-nums">
                        {'★'.repeat(review.rating)} {review.rating}/5
                      </span>
                    </div>
                    {review.comment && (
                      <p className="text-sm leading-relaxed text-stone-700">{review.comment}</p>
                    )}
                    <p className="text-xs text-stone-500">
                      {formatDate(review.created_at.slice(0, 10))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  )
}

export default function HotelDetailPage() {
  const { id } = useParams()
  return id ? <HotelDetails key={id} id={id} /> : null
}
