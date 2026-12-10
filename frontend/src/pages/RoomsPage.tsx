import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

import FilterSidebar from '../components/FilterSidebar'
import Pagination from '../components/Pagination'
import RoomCard from '../components/RoomCard'
import RoomFilters from '../components/RoomFilters'
import { CardGridSkeleton } from '../components/SkeletonCards'
import { useI18n } from '../lib/i18nContext'
import type { PaginatedResponse, Room } from '../types/api'

function RoomResults({
  query,
  onPageChange,
}: {
  query: string
  onPageChange: (nextPage: number) => void
}) {
  const { t } = useI18n()
  const [data, setData] = useState<PaginatedResponse<Room> | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams(query)
    if (!params.get('page')) params.set('page', '1')

    fetch(`/api/rooms/?${params}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (response.status === 400) {
          const details: Record<string, string | string[]> | string[] | null =
            await response.json().catch(() => null)
          const message = details && Object.values(details).flat().find((v): v is string => typeof v === 'string')
          if (!controller.signal.aborted) {
            setError(message || 'invalid-params')
          }
          return
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const result: PaginatedResponse<Room> = await response.json()
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('load-failed')
        }
      })

    return () => controller.abort()
  }, [query])

  if (error === 'invalid-params') return <p role="alert">{t('შეამოწმეთ ძებნის პარამეტრები.', 'Please check your search filters.')}</p>
  if (error === 'load-failed') return <p role="alert">{t('ნომრების ჩატვირთვა ვერ მოხერხდა.', 'Failed to load rooms.')}</p>
  if (error) return <p role="alert">{error}</p>
  if (data === null) return <CardGridSkeleton count={6} label={t('ნომრები იტვირთება…', 'Loading rooms…')} />
  if (data.results.length === 0) return <p>{t('ნომრები ვერ მოიძებნა.', 'No rooms found.')}</p>

  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-stone-600">
        {t(`ნაპოვნია ${data.count} ნომერი`, `Found ${data.count} ${data.count === 1 ? 'room' : 'rooms'}`)}
      </p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.results.map((room) => <RoomCard key={room.id} room={room} />)}
      </div>
      <Pagination page={data.page} totalPages={data.total_pages} onPageChange={onPageChange} />
    </div>
  )
}

export default function RoomsPage() {
  const { t } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.toString()

  function handlePageChange(nextPage: number) {
    const next = new URLSearchParams(searchParams)
    if (nextPage <= 1) next.delete('page')
    else next.set('page', String(nextPage))
    setSearchParams(next)
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="d-title">{t('ნომრები', 'Rooms')}</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
        <FilterSidebar>
          <RoomFilters key={`filters:${query}`} />
        </FilterSidebar>
        <section className="min-w-0" aria-label={t('ნომრების შედეგები', 'Room results')}>
          <RoomResults key={`results:${query}`} query={query} onPageChange={handlePageChange} />
        </section>
      </div>
    </main>
  )
}
