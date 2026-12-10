import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'

import FilterSidebar from '../components/FilterSidebar'
import HotelCard from '../components/HotelCard'
import Pagination from '../components/Pagination'
import { CardGridSkeleton } from '../components/SkeletonCards'
import { getJson } from '../lib/api'
import { useI18n } from '../lib/i18nContext'
import type { Amenity, City, Hotel, PaginatedResponse } from '../types/api'

const HotelsMap = lazy(() => import('../components/HotelsMap'))

function HotelResults({
  cityId,
  search,
  amenitiesParam,
  sort,
  page,
  viewMode,
  onPageChange,
}: {
  cityId: string
  search: string
  amenitiesParam: string
  sort: string
  page: number
  viewMode: 'list' | 'map'
  onPageChange: (nextPage: number) => void
}) {
  const { t } = useI18n()
  const [data, setData] = useState<PaginatedResponse<Hotel> | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams()
    if (viewMode === 'list') params.set('page', String(page))
    if (cityId) params.set('city', cityId)
    if (search) params.set('search', search)
    if (amenitiesParam) params.set('amenities', amenitiesParam)
    if (sort) params.set('sort', sort)

    const url = params.size > 0 ? `/api/hotels/?${params}` : '/api/hotels/'

    getJson<PaginatedResponse<Hotel> | Hotel[]>(url, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        if (Array.isArray(result)) {
          setData({
            count: result.length,
            page: 1,
            total_pages: 1,
            next: null,
            previous: null,
            results: result,
          })
        } else {
          setData(result)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true)
      })

    return () => controller.abort()
  }, [cityId, search, amenitiesParam, sort, page, viewMode])

  if (error) return <p role="alert">{t('სასტუმროების ჩატვირთვა ვერ მოხერხდა.', 'Failed to load hotels.')}</p>
  if (data === null) return <CardGridSkeleton count={6} label={t('სასტუმროები იტვირთება…', 'Loading hotels…')} />
  if (data.results.length === 0) return <p>{t('სასტუმროები ვერ მოიძებნა.', 'No hotels found.')}</p>

  return (
    <div className="space-y-4">
      <p role="status" className="text-sm text-stone-600">
        {t(`ნაპოვნია ${data.count} სასტუმრო`, `Found ${data.count} ${data.count === 1 ? 'hotel' : 'hotels'}`)}
      </p>
      {viewMode === 'map' ? (
        <Suspense fallback={<p role="status" className="d-panel">{t('რუკა იტვირთება…', 'Loading map…')}</p>}>
          <HotelsMap hotels={data.results} />
        </Suspense>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {data.results.map((hotel) => <HotelCard key={hotel.id} hotel={hotel} />)}
          </div>
          <Pagination page={data.page} totalPages={data.total_pages} onPageChange={onPageChange} />
        </>
      )}
    </div>
  )
}

export default function HotelsPage() {
  const { t, cityName, amenityName } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const cityId = searchParams.get('city') ?? ''
  const search = searchParams.get('search') ?? ''
  const sort = searchParams.get('sort') ?? ''
  const amenitiesParam = searchParams.get('amenities') ?? ''
  const selectedAmenities = amenitiesParam ? amenitiesParam.split(',').filter(Boolean) : []
  const parsedPage = Number(searchParams.get('page') ?? '1')
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1

  const [cities, setCities] = useState<City[]>([])
  const [amenities, setAmenities] = useState<Amenity[]>([])
  const [cityError, setCityError] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list')

  useEffect(() => {
    const controller = new AbortController()

    getJson<City[]>('/api/cities/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCities(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setCityError(true)
      })

    getJson<Amenity[]>('/api/amenities/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setAmenities(data)
      })
      .catch(() => { /* კეთილმოწყობის ფილტრი არასავალდებულოა */ })

    return () => controller.abort()
  }, [])

  function updateFilters(
    nextCity: string,
    nextSearch: string,
    nextAmenities: string[],
    nextSort: string,
    nextPage = 1,
  ) {
    const next = new URLSearchParams()
    if (nextCity) next.set('city', nextCity)
    if (nextSearch.trim()) next.set('search', nextSearch.trim())
    if (nextAmenities.length > 0) next.set('amenities', nextAmenities.join(','))
    if (nextSort) next.set('sort', nextSort)
    if (nextPage > 1) next.set('page', String(nextPage))
    setSearchParams(next)
  }

  function toggleAmenity(slug: string) {
    const nextList = selectedAmenities.includes(slug)
      ? selectedAmenities.filter((item) => item !== slug)
      : [...selectedAmenities, slug]
    updateFilters(cityId, search, nextList, sort, 1)
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const nextSearch = String(formData.get('search') ?? '')
    updateFilters(cityId, nextSearch, selectedAmenities, sort, 1)
  }

  const hasFilters = Boolean(cityId || search || sort || selectedAmenities.length > 0)

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="d-title">{t('სასტუმროები', 'Hotels')}</h1>
        <div
          role="group"
          aria-label={t('ჩვენების რეჟიმი', 'Display mode')}
          className="inline-flex rounded-lg border border-surface-border bg-surface p-1"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`min-h-9 rounded-md px-3 text-sm font-medium transition-colors ${
              viewMode === 'list' ? 'bg-soft text-brand font-semibold' : 'text-stone-600 hover:text-ink'
            }`}
          >
            {t('სია', 'List')}
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'map'}
            onClick={() => setViewMode('map')}
            className={`min-h-9 rounded-md px-3 text-sm font-medium transition-colors ${
              viewMode === 'map' ? 'bg-soft text-brand font-semibold' : 'text-stone-600 hover:text-ink'
            }`}
          >
            {t('რუკა', 'Map')}
          </button>
        </div>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
        <FilterSidebar>
          <form key={search} onSubmit={handleSearchSubmit} className="space-y-4">
            <label className="flex flex-col gap-1 text-sm font-medium">
              {t('ძებნა', 'Search')}
              <input
                name="search"
                type="search"
                maxLength={100}
                defaultValue={search}
                placeholder={t('სასტუმრო ან მისამართი', 'Hotel or address')}
                className="d-control font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              {t('ქალაქი', 'City')}
              <select
                className="d-control font-normal"
                value={cityId}
                onChange={(event) => updateFilters(event.target.value, search, selectedAmenities, sort, 1)}
              >
                <option value="">{t('ყველა ქალაქი', 'All cities')}</option>
                {cities.map((city) => (
                  <option key={city.id} value={city.id}>{cityName(city.name)}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              {t('დალაგება', 'Sort by')}
              <select
                className="d-control font-normal"
                value={sort}
                onChange={(event) => updateFilters(cityId, search, selectedAmenities, event.target.value, 1)}
              >
                <option value="">{t('ანბანის მიხედვით', 'Alphabetical')}</option>
                <option value="rating_desc">{t('ჯერ მაღალი რეიტინგი', 'Highest rated first')}</option>
              </select>
            </label>
            {amenities.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="text-sm font-medium">{t('კეთილმოწყობა', 'Amenities')}</legend>
                <div className="space-y-1.5">
                  {amenities.map((amenity) => (
                    <label key={amenity.id} className="flex items-center gap-2 text-sm text-stone-700">
                      <input
                        type="checkbox"
                        checked={selectedAmenities.includes(amenity.slug)}
                        onChange={() => toggleAmenity(amenity.slug)}
                        className="size-4 accent-brand"
                      />
                      {amenityName(amenity.slug, amenity.name)}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div className="grid gap-2">
              <button type="submit" className="d-button w-full">{t('ძებნა', 'Search')}</button>
              <button
                type="button"
                className="d-button d-secondary w-full"
                disabled={!hasFilters}
                onClick={() => setSearchParams({})}
              >
                <span aria-hidden="true">↺</span> {t('გასუფთავება', 'Reset')}
              </button>
            </div>
            {cityError && <p role="alert" className="text-sm text-red-700">{t('ქალაქების ჩატვირთვა ვერ მოხერხდა.', 'Failed to load cities.')}</p>}
          </form>
        </FilterSidebar>
        <section className="min-w-0" aria-label={t('სასტუმროების შედეგები', 'Hotel results')}>
          <HotelResults
            key={`${cityId}:${search}:${amenitiesParam}:${sort}:${page}:${viewMode}`}
            cityId={cityId}
            search={search}
            amenitiesParam={amenitiesParam}
            sort={sort}
            page={page}
            viewMode={viewMode}
            onPageChange={(nextPage) => updateFilters(cityId, search, selectedAmenities, sort, nextPage)}
          />
        </section>
      </div>
    </main>
  )
}
