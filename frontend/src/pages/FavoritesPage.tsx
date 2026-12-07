import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import HotelCard from '../components/HotelCard'
import { getJson } from '../lib/api'
import { useAuth } from '../lib/authContext'
import type { Hotel } from '../types/api'

export default function FavoritesPage() {
  const { favoriteIds } = useAuth()
  const [hotels, setHotels] = useState<Hotel[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getJson<Hotel[]>('/api/favorites/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setHotels(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('რჩეული სასტუმროების ჩატვირთვა ვერ მოხერხდა.')
      })
    return () => controller.abort()
  }, [])

  const visibleHotels = hotels?.filter((hotel) => favoriteIds.has(hotel.id))

  return (
    <section className="space-y-4">
      <h1 className="d-title">რჩეული სასტუმროები</h1>
      {error && <p role="alert" className="d-panel">{error}</p>}
      {!error && hotels === null && <p role="status" className="d-panel">რჩეულები იტვირთება…</p>}
      {visibleHotels?.length === 0 && (
        <div className="d-panel space-y-3">
          <p className="text-stone-600">რჩეული სასტუმროები ჯერ არ გაქვს დამატებული.</p>
          <Link to="/hotels" className="d-button d-secondary">სასტუმროების დათვალიერება</Link>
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
