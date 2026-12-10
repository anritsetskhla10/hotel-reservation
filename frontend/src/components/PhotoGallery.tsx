import { useEffect, useState } from 'react'

import { useI18n } from '../lib/i18nContext'
import type { GalleryPhoto } from '../types/api'

type Props = {
  name: string
  cover: string | null
  photos?: GalleryPhoto[] | null
}

export default function PhotoGallery({ name, cover, photos }: Props) {
  const { t } = useI18n()
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const images = [
    ...(cover ? [{ id: 'cover', image: cover, caption: '' }] : []),
    ...(Array.isArray(photos) ? photos : []),
  ]
  const safeIndex = selectedIndex < images.length ? selectedIndex : 0
  const selected = images[safeIndex]

  useEffect(() => {
    if (!lightboxOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setLightboxOpen(false)
      } else if (event.key === 'ArrowRight' && images.length > 1) {
        setSelectedIndex((current) => (current + 1) % images.length)
      } else if (event.key === 'ArrowLeft' && images.length > 1) {
        setSelectedIndex((current) => (current - 1 + images.length) % images.length)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [lightboxOpen, images.length])

  if (!selected) return null

  return (
    <section aria-label={t('ფოტოგალერეა', 'Photo gallery')}>
      <figure className="relative">
        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label={t('ფოტოს სრულ ეკრანზე გახსნა', 'Open photo fullscreen')}
          className="group relative block w-full cursor-zoom-in overflow-hidden bg-stone-100 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <img
            src={selected.image}
            alt={selected.caption || name}
            className="aspect-4/3 w-full object-cover transition-transform duration-300 group-hover:scale-[1.01] sm:aspect-video"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs"
          >
            {images.length > 1
              ? `${safeIndex + 1} / ${images.length} · ${t('გადიდება', 'Expand')}`
              : t('გადიდება', 'Expand')}
          </span>
        </button>
        {selected.caption && (
          <figcaption className="px-4 pt-3 text-sm text-stone-600">
            {selected.caption}
          </figcaption>
        )}
      </figure>

      {images.length > 1 && (
        <ul className="flex gap-3 overflow-x-auto p-4">
          {images.map((photo, index) => (
            <li key={photo.id} className="shrink-0">
              <button
                type="button"
                aria-label={photo.caption
                  ? t(`ფოტო ${index + 1} — ${photo.caption}`, `Photo ${index + 1} — ${photo.caption}`)
                  : t(`ფოტო ${index + 1}`, `Photo ${index + 1}`)}
                aria-pressed={selected.id === photo.id}
                onClick={() => setSelectedIndex(index)}
                className="rounded-lg ring-brand ring-offset-2 aria-pressed:ring-2 focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <img src={photo.image} alt="" loading="lazy" className="h-14 w-20 rounded-lg object-cover sm:h-16 sm:w-24" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('ფოტოს სრულეკრანიანი ხედი', 'Fullscreen photo viewer')}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-4 sm:p-8"
          onClick={(event) => {
            if (event.target === event.currentTarget) setLightboxOpen(false)
          }}
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-sm text-white/90">
            <span className="tabular-nums">
              {safeIndex + 1} / {images.length}
              {selected.caption ? ` · ${selected.caption}` : ''}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={t('დახურვა', 'Close')}
              className="inline-flex min-h-10 items-center rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/20"
            >
              ✕ {t('დახურვა', 'Close')}
            </button>
          </div>

          <div className="relative flex max-h-[82vh] w-full max-w-5xl items-center justify-center">
            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedIndex((current) => (current - 1 + images.length) % images.length)}
                aria-label={t('წინა ფოტო', 'Previous photo')}
                className="absolute left-2 z-10 grid size-11 place-items-center rounded-full bg-black/60 text-2xl text-white hover:bg-black/80 sm:left-4"
              >
                ‹
              </button>
            )}

            <img
              src={selected.image}
              alt={selected.caption || name}
              className="max-h-[80vh] max-w-full rounded-lg object-contain shadow-2xl"
            />

            {images.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedIndex((current) => (current + 1) % images.length)}
                aria-label={t('შემდეგი ფოტო', 'Next photo')}
                className="absolute right-2 z-10 grid size-11 place-items-center rounded-full bg-black/60 text-2xl text-white hover:bg-black/80 sm:right-4"
              >
                ›
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
