import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

import FilterSidebar from '../components/FilterSidebar'
import Pagination from '../components/Pagination'
import RoomCard from '../components/RoomCard'
import RoomFilters from '../components/RoomFilters'
import type { PaginatedResponse, Room } from '../types/api'

function RoomResults({
  query,
  onPageChange,
}: {
  query: string
  onPageChange: (nextPage: number) => void
}) {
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
            setError(message || 'შეამოწმეთ ძებნის პარამეტრები.')
          }
          return
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const result: PaginatedResponse<Room> = await response.json()
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('ნომრების ჩატვირთვა ვერ მოხერხდა.')
        }
      })

    return () => controller.abort()
  }, [query])

  if (error) return <p role="alert">{error}</p>
  if (data === null) return <p role="status">ნომრები იტვირთება…</p>
  if (data.results.length === 0) return <p>ნომრები ვერ მოიძებნა.</p>

  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-stone-600">ნაპოვნია {data.count} ნომერი</p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.results.map((room) => <RoomCard key={room.id} room={room} />)}
      </div>
      <Pagination page={data.page} totalPages={data.total_pages} onPageChange={onPageChange} />
    </div>
  )
}

export default function RoomsPage() {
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
      <h1 className="d-title">ნომრები</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
        <FilterSidebar>
          <RoomFilters key={`filters:${query}`} />
        </FilterSidebar>
        <section className="min-w-0" aria-label="ნომრების შედეგები">
          <RoomResults key={`results:${query}`} query={query} onPageChange={handlePageChange} />
        </section>
      </div>
    </main>
  )
}
