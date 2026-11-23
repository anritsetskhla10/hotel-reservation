import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'

import FilterSidebar from '../components/FilterSidebar'
import HotelCard from '../components/HotelCard'
import Pagination from '../components/Pagination'
import { getJson } from '../lib/api'
import type { City, Hotel, PaginatedResponse } from '../types/api'

function HotelResults({
  cityId,
  search,
  page,
  onPageChange,
}: {
  cityId: string
  search: string
  page: number
  onPageChange: (nextPage: number) => void
}) {
  const [data, setData] = useState<PaginatedResponse<Hotel> | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ page: String(page) })
    if (cityId) params.set('city', cityId)
    if (search) params.set('search', search)

    getJson<PaginatedResponse<Hotel>>(`/api/hotels/?${params}`, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError('სასტუმროების ჩატვირთვა ვერ მოხერხდა.')
        }
      })

    return () => controller.abort()
  }, [cityId, search, page])

  if (error) return <p role="alert">{error}</p>
  if (data === null) return <p role="status">სასტუმროები იტვირთება…</p>
  if (data.results.length === 0) return <p>სასტუმროები ვერ მოიძებნა.</p>

  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-stone-600">ნაპოვნია {data.count} სასტუმრო</p>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {data.results.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)}
      </div>
      <Pagination page={data.page} totalPages={data.total_pages} onPageChange={onPageChange} />
    </div>
  )
}

export default function HotelsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const cityId = searchParams.get('city') ?? ''
  const search = searchParams.get('search') ?? ''
  const parsedPage = Number(searchParams.get('page') ?? '1')
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1

  const [cities, setCities] = useState<City[]>([])
  const [cityError, setCityError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    getJson<City[]>('/api/cities/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCities(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCityError('ქალაქების ჩატვირთვა ვერ მოხერხდა.')
        }
      })

    return () => controller.abort()
  }, [])

  function updateFilters(nextCity: string, nextSearch: string, nextPage = 1) {
    const next = new URLSearchParams()
    if (nextCity) next.set('city', nextCity)
    if (nextSearch.trim()) next.set('search', nextSearch.trim())
    if (nextPage > 1) next.set('page', String(nextPage))
    setSearchParams(next)
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const nextSearch = String(formData.get('search') ?? '')
    updateFilters(cityId, nextSearch, 1)
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="d-title">სასტუმროები</h1>
      <div className="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
        <FilterSidebar>
          <form key={`${cityId}:${search}`} onSubmit={handleSearchSubmit} className="space-y-4">
            <label className="flex flex-col gap-1 text-sm font-medium">
              ძებნა
              <input
                name="search"
                type="search"
                maxLength={100}
                defaultValue={search}
                placeholder="სასტუმრო ან მისამართი"
                className="d-control font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              ქალაქი
              <select
                className="d-control font-normal"
                value={cityId}
                onChange={(event) => updateFilters(event.target.value, search, 1)}
              >
                <option value="">ყველა ქალაქი</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>{city.name}</option>
                ))}
              </select>
            </label>
            <div className="grid gap-2">
              <button type="submit" className="d-button w-full">ძებნა</button>
              <button
                type="button"
                className="d-button d-secondary w-full"
                disabled={!cityId && !search}
                onClick={() => setSearchParams({})}
              >
                <span aria-hidden="true">↺</span> გასუფთავება
              </button>
            </div>
            {cityError && <p role="alert" className="text-sm text-red-700">{cityError}</p>}
          </form>
        </FilterSidebar>
        <section className="min-w-0" aria-label="სასტუმროების შედეგები">
          <HotelResults
            key={`${cityId}:${search}:${page}`}
            cityId={cityId}
            search={search}
            page={page}
            onPageChange={(nextPage) => updateFilters(cityId, search, nextPage)}
          />
        </section>
      </div>
    </main>
  )
}
