import { useEffect, useMemo, useRef } from 'react'
import { useNavigate } from 'react-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { useI18n } from '../lib/i18nContext'
import type { Hotel } from '../types/api'

type HotelsMapProps = {
  hotels: Hotel[]
  heightClass?: string
  single?: boolean
}

const GEORGIA_CENTER: [number, number] = [42.05, 43.75]

function parseCoordinate(value?: string | null): number | null {
  if (!value) return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function createPinIcon(rating: number | null) {
  const label = rating !== null ? `★ ${rating.toFixed(1)}` : '●'
  return L.divIcon({
    className: 'darchi-map-pin',
    html:
      `<span style="display:inline-flex;align-items:center;justify-content:center;` +
      `padding:4px 9px;border-radius:9999px;background:#215b45;color:#ffffff;` +
      `font-size:12px;font-weight:700;white-space:nowrap;border:2px solid #ffffff;` +
      `box-shadow:0 3px 10px rgba(0,0,0,0.22);transform:translate(-50%,-50%);">${label}</span>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -16],
  })
}

export default function HotelsMap({
  hotels,
  heightClass = 'h-[30rem]',
  single = false,
}: HotelsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const navigate = useNavigate()
  const { t, localized, cityName } = useI18n()

  const mappable = useMemo(
    () =>
      hotels
        .map((hotel) => {
          const lat = parseCoordinate(hotel.latitude)
          const lng = parseCoordinate(hotel.longitude)
          if (lat === null || lng === null) return null
          return { hotel, lat, lng }
        })
        .filter((entry): entry is { hotel: Hotel; lat: number; lng: number } => entry !== null),
    [hotels],
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, {
      scrollWheelZoom: !single,
    }).setView(GEORGIA_CENTER, 7)

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    const points: [number, number][] = []

    for (const { hotel, lat, lng } of mappable) {
      points.push([lat, lng])
      const marker = L.marker([lat, lng], {
        icon: createPinIcon(hotel.average_rating),
      }).addTo(map)

      const popupRoot = document.createElement('div')
      popupRoot.style.minWidth = '180px'
      popupRoot.style.fontFamily = 'inherit'

      const cityEl = document.createElement('p')
      cityEl.textContent = cityName(hotel.city.name)
      cityEl.style.margin = '0 0 2px'
      cityEl.style.fontSize = '12px'
      cityEl.style.fontWeight = '600'
      cityEl.style.color = 'var(--color-brand)'
      popupRoot.appendChild(cityEl)

      const titleEl = document.createElement('p')
      titleEl.textContent = localized(hotel.name, hotel.name_en)
      titleEl.style.margin = '0 0 4px'
      titleEl.style.fontSize = '14px'
      titleEl.style.fontWeight = '700'
      titleEl.style.color = 'var(--color-ink)'
      popupRoot.appendChild(titleEl)

      const addressEl = document.createElement('p')
      addressEl.textContent = localized(hotel.address, hotel.address_en)
      addressEl.style.margin = '0 0 8px'
      addressEl.style.fontSize = '12px'
      addressEl.style.color = 'var(--color-stone-600)'
      popupRoot.appendChild(addressEl)

      if (!single) {
        const linkEl = document.createElement('a')
        linkEl.href = `/hotels/${hotel.id}`
        linkEl.textContent = t('დეტალების ნახვა →', 'View hotel →')
        linkEl.style.display = 'inline-block'
        linkEl.style.fontSize = '12px'
        linkEl.style.fontWeight = '600'
        linkEl.style.color = 'var(--color-brand)'
        linkEl.style.textDecoration = 'underline'
        linkEl.addEventListener('click', (event) => {
          event.preventDefault()
          void navigate(`/hotels/${hotel.id}`)
        })
        popupRoot.appendChild(linkEl)
      }

      marker.bindPopup(popupRoot)
    }

    if (points.length === 1) {
      map.setView(points[0], single ? 15 : 13)
    } else if (points.length > 1) {
      map.fitBounds(L.latLngBounds(points), { padding: [36, 36], maxZoom: 14 })
    }

    return () => {
      map.remove()
    }
  }, [mappable, single, navigate, t, localized, cityName])

  if (mappable.length === 0) {
    return (
      <p className="d-panel text-sm text-stone-600">
        {t('არჩეულ სასტუმროებს რუკის კოორდინატები ჯერ არ აქვს მითითებული.', 'No map coordinates are set for the selected hotels yet.')}
      </p>
    )
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={t('სასტუმროების ინტერაქტიული რუკა', 'Interactive hotel map')}
      className={`relative z-0 w-full overflow-hidden rounded-xl border border-surface-border ${heightClass}`}
    />
  )
}
