import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'

import { getJson } from '../lib/api'
import { todayInTbilisi } from '../lib/bookingDates'
import { useI18n } from '../lib/i18nContext'
import type { Amenity, City, RoomType } from '../types/api'

const inputClass = 'd-control'
const roomTypeKeys: RoomType[] = ['single', 'double', 'twin', 'triple', 'family', 'deluxe', 'other']

export default function RoomFilters() {
  const { t, cityName, amenityName, roomTypeName } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const [error, setError] = useState('')
  const [cities, setCities] = useState<City[]>([])
  const [amenities, setAmenities] = useState<Amenity[]>([])
  const [selectedCity, setSelectedCity] = useState(searchParams.get('city') ?? '')
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>(() => {
    const raw = searchParams.get('amenities') ?? ''
    return raw ? raw.split(',').filter(Boolean) : []
  })
  const hotelId = searchParams.get('hotel')
  const today = todayInTbilisi()

  const fields = [
    { name: 'guests', label: t('სტუმრების რაოდენობა', 'Guests'), type: 'number', min: '1', step: '1' },
    { name: 'min_price', label: t('მინ. ფასი (₾)', 'Min price (₾)'), type: 'number', min: '0', step: '0.01' },
    { name: 'max_price', label: t('მაქს. ფასი (₾)', 'Max price (₾)'), type: 'number', min: '0', step: '0.01' },
    { name: 'check_in', label: t('შესვლა', 'Check-in'), type: 'date', min: undefined, step: undefined },
    { name: 'check_out', label: t('გასვლა', 'Check-out'), type: 'date', min: undefined, step: undefined },
  ] as const

  useEffect(() => {
    const controller = new AbortController()
    if (!hotelId) {
      getJson<City[]>('/api/cities/', controller.signal)
        .then((data) => {
          if (!controller.signal.aborted) setCities(data)
        })
        .catch(() => { /* ქალაქების სია დროებით მიუწვდომელია. */ })
    }
    getJson<Amenity[]>('/api/amenities/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setAmenities(data)
      })
      .catch(() => { /* კეთილმოწყობის ფილტრი არასავალდებულოა. */ })
    return () => controller.abort()
  }, [hotelId])

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()

        const next = new URLSearchParams()
        if (hotelId) next.set('hotel', hotelId)

        new FormData(event.currentTarget).forEach((value, name) => {
          if (name === 'amenity') return
          if (typeof value === 'string' && value.trim()) {
            next.set(name, value.trim())
          }
        })
        if (selectedAmenities.length > 0) {
          next.set('amenities', selectedAmenities.join(','))
        }

        const checkIn = next.get('check_in')
        const checkOut = next.get('check_out')
        if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
          setError(t('მიუთითეთ შესვლისა და გასვლის ორივე თარიღი.', 'Please select both check-in and check-out dates.'))
          return
        }
        if (checkIn && checkIn < today) {
          setError(t('შესვლის თარიღი წარსულში არ უნდა იყოს.', 'Check-in date cannot be in the past.'))
          return
        }
        if (checkIn && checkOut && checkOut <= checkIn) {
          setError(t('გასვლის თარიღი შესვლაზე გვიან უნდა იყოს.', 'Check-out date must be after check-in.'))
          return
        }

        const minPrice = next.get('min_price')
        const maxPrice = next.get('max_price')
        if (minPrice !== null && maxPrice !== null && Number(minPrice) > Number(maxPrice)) {
          setError(t('მაქსიმალური ფასი მინიმალურზე ნაკლებია.', 'Max price cannot be lower than min price.'))
          return
        }

        setError('')
        setSearchParams(next)
      }}
      onReset={() => {
        setError('')
        setSelectedCity('')
        setSelectedAmenities([])
        setSearchParams(hotelId ? { hotel: hotelId } : {})
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        <label className="space-y-1 text-sm">
          <span>{t('ძებნა', 'Search')}</span>
          <input
            className={inputClass}
            name="search"
            type="search"
            maxLength={100}
            placeholder={t('ნომერი ან სასტუმრო', 'Room or hotel')}
            defaultValue={searchParams.get('search') ?? ''}
          />
        </label>

        {!hotelId && (
          <label className="space-y-1 text-sm">
            <span>{t('ქალაქი', 'City')}</span>
            <select name="city" className={inputClass}
              value={selectedCity}
              onChange={(event) => setSelectedCity(event.currentTarget.value)}>
              <option value="">{t('ყველა ქალაქი', 'All cities')}</option>
              {cities.map((city) => (
                <option key={city.id} value={String(city.id)}>{cityName(city.name)}</option>
              ))}
            </select>
          </label>
        )}

        <label className="space-y-1 text-sm">
          <span>{t('ნომრის ტიპი', 'Room type')}</span>
          <select name="room_type" className={inputClass}
            defaultValue={searchParams.get('room_type') ?? ''}>
            <option value="">{t('ყველა ტიპი', 'All types')}</option>
            {roomTypeKeys.map((value) => (
              <option key={value} value={value}>{roomTypeName(value)}</option>
            ))}
          </select>
        </label>

        {fields.map(({ name, label, type, min, step }) => (
          <label key={name} className="space-y-1 text-sm">
            <span>{label}</span>
            <input
              className={inputClass}
              name={name}
              type={type}
              min={type === 'date' ? today : min}
              step={step}
              defaultValue={searchParams.get(name) ?? ''}
            />
          </label>
        ))}

        <label className="space-y-1 text-sm">
          <span>{t('დალაგება', 'Sort by')}</span>
          <select name="sort" className={inputClass}
            defaultValue={searchParams.get('sort') ?? ''}>
            <option value="">{t('ნაგულისხმევი რიგი', 'Default order')}</option>
            <option value="price_asc">{t('ჯერ იაფი ნომრები', 'Price: low to high')}</option>
            <option value="price_desc">{t('ჯერ ძვირი ნომრები', 'Price: high to low')}</option>
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span>{t('გამორჩეული ნომრები', 'Featured rooms')}</span>
          <select name="is_featured" className={inputClass}
            defaultValue={searchParams.get('is_featured') ?? ''}>
            <option value="">{t('ყველა ნომერი', 'All rooms')}</option>
            <option value="true">{t('მხოლოდ გამორჩეული', 'Featured only')}</option>
            <option value="false">{t('მხოლოდ დანარჩენი', 'Standard only')}</option>
          </select>
        </label>

        {amenities.length > 0 && (
          <fieldset className="space-y-2 sm:col-span-2 lg:col-span-1">
            <legend className="text-sm font-medium">{t('კეთილმოწყობა', 'Amenities')}</legend>
            <div className="space-y-1.5">
              {amenities.map((amenity) => (
                <label key={amenity.id} className="flex items-center gap-2 text-sm text-stone-700">
                  <input
                    type="checkbox"
                    name="amenity"
                    checked={selectedAmenities.includes(amenity.slug)}
                    onChange={() => {
                      setSelectedAmenities((current) =>
                        current.includes(amenity.slug)
                          ? current.filter((item) => item !== amenity.slug)
                          : [...current, amenity.slug],
                      )
                    }}
                    className="size-4 accent-brand"
                  />
                  {amenityName(amenity.slug, amenity.name)}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        <button type="submit" className="d-button">
          {t('ძებნა', 'Search')}
        </button>
        <button type="reset" className="d-button d-secondary">
          <span aria-hidden="true">↺</span> {t('გასუფთავება', 'Reset')}
        </button>
      </div>
    </form>
  )
}
