import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import HotelCard from '../components/HotelCard'
import { CardGridSkeleton } from '../components/SkeletonCards'
import { getJson } from '../lib/api'
import { useAuth } from '../lib/authContext'
import { useI18n } from '../lib/i18nContext'
import type { Hotel } from '../types/api'

export default function FavoritesPage() {
  const { t } = useI18n()
  const { favoriteIds } = useAuth()
  const [hotels, setHotels] = useState<Hotel[] | null>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getJson<Hotel[]>('/api/favorites/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setHotels(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setHasError(true)
      })
    return () => controller.abort()
  }, [])

  const visibleHotels = hotels?.filter((hotel) => favoriteIds.has(hotel.id))

  return (
    <section className="space-y-4">
      <h1 className="d-title">{t('რჩეული სასტუმროები', 'Favorite hotels')}</h1>
      {hasError && <p role="alert" className="d-panel">{t('რჩეული სასტუმროების ჩატვირთვა ვერ მოხერხდა.', 'Could not load favorite hotels.')}</p>}
      {!hasError && hotels === null && (
        <CardGridSkeleton
          count={2}
          label={t('რჩეულები იტვირთება…', 'Loading favorites…')}
          columnsClass="grid gap-5 sm:grid-cols-2"
        />
      )}
      {visibleHotels?.length === 0 && (
        <div className="d-panel space-y-3">
          <p className="text-stone-600">{t('რჩეული სასტუმროები ჯერ არ გაქვს დამატებული.', 'You have not saved any favorite hotels yet.')}</p>
          <Link to="/hotels" className="d-button d-secondary">{t('სასტუმროების დათვალიერება', 'Browse hotels')}</Link>
        </div>
      )}
      {visibleHotels && visibleHotels.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {visibleHotels.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)}
        </div>
      )}
    </section>
  )
}
