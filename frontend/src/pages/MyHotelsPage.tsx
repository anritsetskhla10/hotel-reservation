import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'

import { getJson, postWithCsrf, sendWithCsrf } from '../lib/api'
import { useI18n } from '../lib/i18nContext'
import type { Amenity, City } from '../types/api'
import MyHotelRooms from './MyHotelRooms'
import OwnerGallery from '../components/OwnerGallery'

type MyHotel = {
  id: number
  name: string
  name_en?: string
  city: number
  city_name: string
  address: string
  address_en?: string
  description: string
  description_en?: string
  latitude?: string | null
  longitude?: string | null
  photo: string | null
  amenities: number[]
  is_active: boolean
  publication_status: 'pending' | 'published'
  publication_status_display: string
}

const endpoint = '/api/my/hotels/'
const inputClass = 'd-control'

export default function MyHotelsPage() {
  const { t, cityName } = useI18n()
  const [params, setParams] = useSearchParams()
  const hotelId = params.get('hotel')
  const adding = params.get('action') === 'new'
  const view = params.get('manage') ?? 'info'
  const [hotels, setHotels] = useState<MyHotel[] | null>(null)
  const [cities, setCities] = useState<City[]>([])
  const [amenities, setAmenities] = useState<Amenity[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const [notice, setNotice] = useState<{ hotelId: number; message: string } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    Promise.all([
      getJson<MyHotel[]>(endpoint, signal),
      getJson<City[]>('/api/cities/', signal),
      getJson<Amenity[]>('/api/amenities/', signal).catch(() => [] as Amenity[]),
    ])
      .then(([hotelList, cityList, amenityList]) => {
        if (signal.aborted) return
        setHotels(hotelList)
        setCities(cityList)
        setAmenities(amenityList)
      })
      .catch(() => {
        if (!signal.aborted) setLoadFailed(true)
      })

    return () => controller.abort()
  }, [])

  const selectedHotel = hotels?.find((hotel) => String(hotel.id) === hotelId)
  const listPath = '/profile?tab=hotels'
  const addPath = listPath + '&action=new'

  function saveHotel(hotel: MyHotel, editing: boolean) {
    const previous = hotels?.find((item) => item.id === hotel.id)
    setHotels((current) => editing
      ? (current ?? []).map((item) => item.id === hotel.id ? hotel : item)
      : [hotel, ...(current ?? [])])
    const returnedToPending = editing
      && previous?.publication_status === 'published'
      && hotel.publication_status === 'pending'
    setNotice({
      hotelId: hotel.id,
      message: !editing
        ? t('განაცხადი გაიგზავნა. სასტუმრო განხილვის მოლოდინშია.', 'Submission received. Your hotel is pending review.')
        : returnedToPending
          ? t('სასტუმროს ცვლილებები შენახულია. სასტუმრო დაბრუნდა განხილვის მოლოდინში.', 'Hotel changes saved. The hotel has returned to pending review.')
          : t('სასტუმროს ცვლილებები შენახულია.', 'Hotel changes saved.'),
    })
    if (!editing) setParams({ tab: 'hotels', hotel: String(hotel.id) })
  }

  if (loadFailed) {
    return (
      <p role="alert" className="d-panel">
        {t('სასტუმროებისა და ქალაქების ჩატვირთვა ვერ მოხერხდა.', 'Could not load hotels and cities.')}
      </p>
    )
  }
  if (!hotels) return <p role="status" className="d-panel">{t('სასტუმროები იტვირთება…', 'Loading hotels…')}</p>

  if (adding) {
    return (
      <section className="space-y-4">
        <Link to={listPath} className="text-sm font-semibold text-brand underline">← {t('ჩემი სასტუმროები', 'My hotels')}</Link>
        <h1 className="d-title">{t('სასტუმროს დამატება', 'Add a hotel')}</h1>
        <HotelForm cities={cities} amenities={amenities} onSaved={(hotel) => saveHotel(hotel, false)} />
      </section>
    )
  }

  if (selectedHotel) {
    const hotelPath = listPath + '&hotel=' + selectedHotel.id
    const sections = [
      ['info', t('ინფორმაცია', 'Info')],
      ['rooms', t('ნომრები', 'Rooms')],
      ['photos', t('ფოტოები', 'Photos')],
    ]
    return (
      <section className="space-y-4">
        <Link to={listPath} className="text-sm font-semibold text-brand underline">← {t('ჩემი სასტუმროები', 'My hotels')}</Link>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="d-title">{selectedHotel.name}</h1>
          <HotelState hotel={selectedHotel} />
        </div>
        <nav aria-label={t('სასტუმროს მართვის განყოფილებები', 'Hotel management sections')} className="flex flex-wrap gap-2">
          {sections.map(([key, label]) => (
            <Link key={key} to={key === 'info' ? hotelPath : hotelPath + '&manage=' + key}
              aria-current={(view === key || (key === 'info' && !sections.some(([section]) => section === view))) ? 'page' : undefined}
              className="d-button d-secondary aria-[current=page]:border-brand aria-[current=page]:bg-soft">
              {label}
            </Link>
          ))}
        </nav>
        {notice?.hotelId === selectedHotel.id && <p role="status" className="d-notice">{notice.message}</p>}
        {view === 'rooms' ? <MyHotelRooms key={selectedHotel.id} hotelId={selectedHotel.id} />
          : view === 'photos' ? <OwnerGallery key={selectedHotel.id} endpoint={`${endpoint}${selectedHotel.id}/photos/`} />
          : <HotelForm key={selectedHotel.id} cities={cities} amenities={amenities} hotel={selectedHotel} onSaved={(hotel) => saveHotel(hotel, true)} />}
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="d-title">{t('ჩემი სასტუმროები', 'My hotels')}</h1>
        <Link to={addPath} className="d-button">{t('სასტუმროს დამატება', 'Add a hotel')}</Link>
      </div>
      {hotelId && <p role="alert" className="d-panel">{t('სასტუმრო ვერ მოიძებნა.', 'Hotel not found.')}</p>}
      {hotels.length === 0 && <p className="d-panel text-stone-600">{t('სასტუმრო ჯერ არ გაქვს დამატებული.', 'You have not listed any hotels yet.')}</p>}
      {hotels.map((hotel) => (
        <article key={hotel.id} className="d-panel grid gap-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
          {hotel.photo ? <img src={hotel.photo} alt="" loading="lazy" className="h-28 w-full rounded-lg object-cover" />
            : <div className="h-28 rounded-lg bg-soft" />}
          <div className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-lg font-semibold">{hotel.name}</h2>
              <HotelState hotel={hotel} />
            </div>
            <p className="text-sm text-stone-600">{cityName(hotel.city_name)} · {hotel.address}</p>
            <Link to={listPath + '&hotel=' + hotel.id} className="d-button d-secondary">{t('სასტუმროს მართვა', 'Manage hotel')}</Link>
          </div>
        </article>
      ))}
    </section>
  )
}

function HotelState({ hotel }: { hotel: MyHotel }) {
  const { t, hotelStatusName } = useI18n()
  return (
    <span className={`rounded-md px-2 py-1 text-xs font-semibold ${hotel.publication_status === 'pending' ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-soft text-brand'}`}>
      {hotelStatusName(hotel.publication_status, hotel.publication_status_display)}
      {!hotel.is_active && t(' · გამორთულია', ' · Paused')}
    </span>
  )
}

function HotelForm({ cities, amenities, hotel, onSaved }: {
  cities: City[]
  amenities: Amenity[]
  hotel?: MyHotel
  onSaved: (hotel: MyHotel) => void
}) {
  const { t, cityName, amenityName } = useI18n()
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fieldLabels: Record<string, string> = {
    name: t('სახელი', 'Name'),
    name_en: t('სახელი (EN)', 'Name (EN)'),
    city: t('ქალაქი', 'City'),
    address: t('მისამართი', 'Address'),
    address_en: t('მისამართი (EN)', 'Address (EN)'),
    description: t('აღწერა', 'Description'),
    description_en: t('აღწერა (EN)', 'Description (EN)'),
    latitude: t('განედი (Latitude)', 'Latitude'),
    longitude: t('გრძედი (Longitude)', 'Longitude'),
    photo: t('მთავარი ფოტო', 'Cover photo'),
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const form = event.currentTarget
    const data = new FormData(form)
    const photo = data.get('photo')
    const hasNewPhoto = photo instanceof File && Boolean(photo.name)
    if (hotel && !hasNewPhoto) data.delete('photo')
    if (hotel) data.set('is_active', String(data.has('is_active')))
    const rawLat = String(data.get('latitude') ?? '').trim()
    const rawLng = String(data.get('longitude') ?? '').trim()
    if (!rawLat) data.delete('latitude')
    if (!rawLng) data.delete('longitude')
    const selectedAmenityIds = data.getAll('amenities').map((value) => Number(value)).filter(Number.isInteger)
    setSubmitting(true)
    setSubmitError('')

    try {
      const response = hotel
        ? hasNewPhoto
          ? await sendWithCsrf(`${endpoint}${hotel.id}/`, 'PATCH', data)
          : await sendWithCsrf(`${endpoint}${hotel.id}/`, 'PATCH', {
            name: String(data.get('name') ?? ''),
            name_en: String(data.get('name_en') ?? ''),
            city: Number(data.get('city')),
            address: String(data.get('address') ?? ''),
            address_en: String(data.get('address_en') ?? ''),
            description: String(data.get('description') ?? ''),
            description_en: String(data.get('description_en') ?? ''),
            latitude: rawLat || null,
            longitude: rawLng || null,
            is_active: data.get('is_active') === 'true',
            amenities: selectedAmenityIds,
          })
        : await postWithCsrf(endpoint, data)

      if (response.status === 400) {
        const errors: Record<string, unknown> | null = await response.json().catch(() => null)
        const messages = Object.entries(errors ?? {}).flatMap(([field, value]) =>
          [value].flat().filter((message): message is string => typeof message === 'string')
            .map((message) => fieldLabels[field] ? `${fieldLabels[field]} — ${message}` : message),
        )
        setSubmitError(messages.join(' ') || t('შეამოწმეთ სასტუმროს მონაცემები.', 'Please check the hotel details.'))
        return
      }

      if (response.status === 401 || response.status === 403) {
        setSubmitError(t('მონაცემების შესანახად განაახლეთ გვერდი და შეამოწმეთ შესვლა.', 'Please refresh the page and confirm you are signed in.'))
        return
      }

      if (!response.ok) throw new Error('Hotel save failed')

      const saved: MyHotel = await response.json()
      if (!hotel) form.reset()
      onSaved(saved)
    } catch {
      setSubmitError(t('სასტუმროს შენახვა ვერ მოხერხდა. სცადეთ ხელახლა.', 'Could not save hotel. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
      <form onSubmit={handleSubmit} encType="multipart/form-data"
        className="d-panel space-y-4">
        <h3 className="text-lg font-semibold">{hotel ? t('სასტუმროს რედაქტირება', 'Edit hotel') : t('სასტუმროს დამატება', 'Add a hotel')}</h3>
        {!hotel && (
          <p className="text-sm text-stone-600">
            {t('სასტუმრო გამოჩნდება საჯარო სიაში ადმინისტრატორის დამტკიცების შემდეგ.', 'Your hotel will appear in the public catalog once approved by a moderator.')}
          </p>
        )}
        {hotel?.publication_status === 'published' && (
          <p className="text-sm text-stone-600">
            {t(
              'მონაცემების ან ფოტოს შეცვლისას სასტუმრო ხელახლა გადავა განხილვის მოლოდინში. დროებით გამორთვა სტატუსს არ ცვლის.',
              'Editing details or the cover photo returns the hotel to pending review. Pausing visibility does not reset approval.',
            )}
          </p>
        )}
        {cities.length === 0 && <p role="status">{t('სიაში ქალაქები ჯერ არ არის.', 'No cities available yet.')}</p>}
        <fieldset disabled={submitting || cities.length === 0} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span>{t('სახელი', 'Name')}</span>
            <input name="name" maxLength={200} defaultValue={hotel?.name} required className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('ქალაქი', 'City')}</span>
            <select name="city" required defaultValue={hotel?.city ?? ''} className={inputClass}>
              <option value="" disabled>{t('აირჩიეთ ქალაქი', 'Select a city')}</option>
              {cities.map((city) => <option value={city.id} key={city.id}>{cityName(city.name)}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('მისამართი', 'Address')}</span>
            <input name="address" maxLength={255} defaultValue={hotel?.address} required className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('მთავარი ფოტო', 'Cover photo')}</span>
            <input name="photo" type="file" accept="image/*" required={!hotel} className={inputClass} />
            {hotel && <span className="block text-stone-600">{t('ახალი ფაილი აირჩიე მთავარი ფოტოს შესაცვლელად.', 'Choose a new file to replace the cover photo.')}</span>}
          </label>
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>{t('აღწერა', 'Description')}</span>
            <textarea name="description" rows={4} defaultValue={hotel?.description} required className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('განედი / Latitude (არასავალდებულო)', 'Latitude (optional)')}</span>
            <input name="latitude" type="number" step="0.000001" min="-90" max="90" placeholder="41.690812" defaultValue={hotel?.latitude ?? ''} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('გრძედი / Longitude (არასავალდებულო)', 'Longitude (optional)')}</span>
            <input name="longitude" type="number" step="0.000001" min="-180" max="180" placeholder="44.800715" defaultValue={hotel?.longitude ?? ''} className={inputClass} />
          </label>
          <details className="rounded-lg border border-surface-border bg-canvas/60 p-3.5 sm:col-span-2">
            <summary className="cursor-pointer text-sm font-medium text-brand">
              {t('ინგლისური ვერსია (არასავალდებულო)', 'English translation (optional)')}
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span>{t('სახელი (EN)', 'Name (EN)')}</span>
                <input name="name_en" maxLength={200} defaultValue={hotel?.name_en ?? ''} className={inputClass} />
              </label>
              <label className="space-y-1 text-sm">
                <span>{t('მისამართი (EN)', 'Address (EN)')}</span>
                <input name="address_en" maxLength={255} defaultValue={hotel?.address_en ?? ''} className={inputClass} />
              </label>
              <label className="space-y-1 text-sm sm:col-span-2">
                <span>{t('აღწერა (EN)', 'Description (EN)')}</span>
                <textarea name="description_en" rows={3} defaultValue={hotel?.description_en ?? ''} className={inputClass} />
              </label>
            </div>
          </details>
          {amenities.length > 0 && (
            <fieldset className="space-y-2 sm:col-span-2">
              <legend className="text-sm font-medium">{t('კეთილმოწყობა', 'Amenities')}</legend>
              <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-4">
                {amenities.map((amenity) => (
                  <label key={amenity.id} className="flex items-center gap-2 text-sm text-stone-700">
                    <input
                      type="checkbox"
                      name="amenities"
                      value={amenity.id}
                      defaultChecked={hotel?.amenities.includes(amenity.id)}
                      className="size-4 accent-brand"
                    />
                    {amenityName(amenity.slug, amenity.name)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {hotel && (
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="is_active" defaultChecked={hotel.is_active} className="size-4 accent-brand" />
              {t('აქტიური სასტუმრო', 'Active hotel')}
            </label>
          )}
        </fieldset>
        {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
        <button type="submit" disabled={submitting || cities.length === 0}
          className="d-button">
          {submitting
            ? t('ინახება…', 'Saving…')
            : hotel ? t('ცვლილებების შენახვა', 'Save changes') : t('განაცხადის გაგზავნა', 'Submit for review')}
        </button>
      </form>
  )
}
