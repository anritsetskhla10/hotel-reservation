import { useEffect, useState, type FormEvent } from 'react'

import { getJson, sendWithCsrf } from '../lib/api'
import { useI18n } from '../lib/i18nContext'
import type { GalleryPhoto } from '../types/api'

type ManagedPhoto = GalleryPhoto & { position: number }

export default function OwnerGallery({ endpoint }: { endpoint: string }) {
  const { t } = useI18n()
  const [photos, setPhotos] = useState<ManagedPhoto[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    getJson<ManagedPhoto[]>(endpoint, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPhotos(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true)
      })
    return () => controller.abort()
  }, [endpoint])

  async function changePhoto(
    method: 'POST' | 'PATCH' | 'DELETE',
    photoId?: number,
    form?: HTMLFormElement,
  ) {
    if (saving) return
    const data = form ? new FormData(form) : undefined
    const path = photoId === undefined ? endpoint : `${endpoint}${photoId}/`
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const response = await sendWithCsrf(path, method, data)
      if (response.status === 400) {
        const errors: Record<string, string[]> = await response.json().catch(() => ({}))
        setError(Object.values(errors).flat().join(' ') || t('შეამოწმეთ ფოტოს მონაცემები.', 'Please check photo details.'))
        return
      }
      if (response.status === 401 || response.status === 403) {
        setError(t('მონაცემების შესანახად განაახლეთ გვერდი და შეამოწმეთ შესვლა.', 'Please refresh and verify your session.'))
        return
      }
      if (!response.ok) throw new Error('Gallery update failed')

      if (method === 'DELETE') {
        setPhotos((current) => current?.filter((photo) => photo.id !== photoId) ?? [])
        setConfirmDeleteId(null)
        setNotice(t('ფოტო გალერეიდან ამოიღეთ.', 'Photo removed from gallery.'))
      } else {
        const updated: ManagedPhoto = await response.json()
        setPhotos((current) => method === 'POST'
          ? [...(current ?? []), updated]
          : (current ?? []).map((photo) => photo.id === updated.id ? updated : photo))
        if (method === 'POST') form?.reset()
        setNotice(method === 'POST' ? t('ფოტო დაემატა.', 'Photo uploaded.') : t('ცვლილება შენახულია.', 'Changes saved.'))
      }
    } catch {
      setError(t('ცვლილება ვერ შეინახა. სცადეთ ხელახლა.', 'Could not save changes. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  function submitPhoto(event: FormEvent<HTMLFormElement>, photoId?: number) {
    event.preventDefault()
    void changePhoto(photoId === undefined ? 'POST' : 'PATCH', photoId, event.currentTarget)
  }

  if (loadError) return <p role="alert" className="d-panel">{t('გალერეის ჩატვირთვა ვერ მოხერხდა.', 'Failed to load gallery.')}</p>
  if (!photos) return <p role="status" className="d-panel">{t('გალერეა იტვირთება…', 'Loading gallery…')}</p>

  const orderedPhotos = [...photos].sort((a, b) => a.position - b.position || a.id - b.id)

  return (
    <section aria-label={t('გალერეის მართვა', 'Manage gallery')} className="space-y-4">
      {error && <p role="alert" className="d-notice text-red-700">{error}</p>}
      {notice && <p role="status" className="d-notice">{notice}</p>}

      {photos.length === 0 && (
        <p className="d-panel text-sm text-stone-600">{t('დამატებითი ფოტოები ჯერ არ გაქვთ.', 'No gallery photos yet.')}</p>
      )}

      {orderedPhotos.map((photo) => (
        <form key={photo.id} onSubmit={(event) => submitPhoto(event, photo.id)}
          className="d-panel grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
          <img src={photo.image} alt={photo.caption || t('გალერეის ფოტო', 'Gallery photo')} loading="lazy"
            className="h-28 w-full rounded-lg object-cover" />
          <fieldset disabled={saving} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-sm">
                <span>{t('აღწერა', 'Caption')}</span>
                <input name="caption" maxLength={200} defaultValue={photo.caption} className="d-control" />
              </label>
              <label className="space-y-1 text-sm">
                <span>{t('რიგითობა', 'Position')}</span>
                <input name="position" type="number" min={0} max={2147483647} required
                  defaultValue={photo.position} className="d-control" />
              </label>
            </div>
            {confirmDeleteId === photo.id ? (
              <div className="space-y-2">
                <p className="text-sm">{t('ამოვიღოთ ეს ფოტო გალერეიდან?', 'Remove this photo from the gallery?')}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="d-button d-secondary border-red-200 text-red-700"
                    onClick={() => void changePhoto('DELETE', photo.id)}>
                    {t('წაშლის დადასტურება', 'Confirm removal')}
                  </button>
                  <button type="button" className="d-button d-secondary"
                    onClick={() => setConfirmDeleteId(null)}>
                    {t('დატოვება', 'Keep')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="d-button d-secondary">{t('შენახვა', 'Save')}</button>
                <button type="button" className="d-button d-secondary"
                  onClick={() => setConfirmDeleteId(photo.id)}>
                  {t('ფოტოს ამოღება', 'Remove photo')}
                </button>
              </div>
            )}
          </fieldset>
        </form>
      ))}

      <form onSubmit={submitPhoto} encType="multipart/form-data" className="d-panel space-y-3">
        <fieldset disabled={saving} className="space-y-3">
          <legend className="text-base font-semibold">{t('დამატებითი ფოტოს ატვირთვა', 'Upload gallery photo')}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm sm:col-span-2">
              <span>{t('ფოტო (JPEG, PNG ან WEBP, მაქს. 5 მბ)', 'Photo (JPEG, PNG or WEBP, max 5 MB)')}</span>
              <input aria-label={t('ფოტო', 'Photo')} type="file" name="image" accept="image/jpeg,image/png,image/webp" required className="d-control" />
            </label>
            <label className="space-y-1 text-sm">
              <span>{t('აღწერა', 'Caption')}</span>
              <input name="caption" maxLength={200} className="d-control" />
            </label>
            <label className="space-y-1 text-sm">
              <span>{t('რიგითობა', 'Position')}</span>
              <input name="position" type="number" min={0} max={2147483647} required
                defaultValue={0} className="d-control" />
            </label>
          </div>
          <button type="submit" className="d-button">
            {saving ? t('იტვირთება…', 'Uploading…') : t('ფოტოს დამატება', 'Add photo')}
          </button>
        </fieldset>
      </form>
    </section>
  )
}
