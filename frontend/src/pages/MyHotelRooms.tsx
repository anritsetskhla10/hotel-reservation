import { useEffect, useState, type FormEvent } from 'react'

import OwnerGallery from '../components/OwnerGallery'
import { getJson, postWithCsrf, sendWithCsrf } from '../lib/api'
import { useI18n } from '../lib/i18nContext'
import type { RoomType } from '../types/api'

type ManagedRoom = {
  id: number
  room_number: string
  name: string
  name_en?: string
  room_type: RoomType
  room_type_display: string
  description: string
  description_en?: string
  photo: string | null
  capacity: number
  price_per_night: string
  is_active: boolean
  is_featured: boolean
}

const roomTypes: Record<RoomType, { capacity?: number; fixed?: boolean }> = {
  single: { capacity: 1, fixed: true },
  double: { capacity: 2, fixed: true },
  twin: { capacity: 2, fixed: true },
  triple: { capacity: 3, fixed: true },
  family: { capacity: 4 },
  deluxe: { capacity: 2 },
  other: {},
}

const fields = [
  { name: 'room_number', labelKa: 'ნომრის კოდი', labelEn: 'Room number', maxLength: 20 },
  { name: 'name', labelKa: 'სახელი', labelEn: 'Name', maxLength: 200 },
] as const

const inputClass = 'd-control'

export default function MyHotelRooms({ hotelId }: { hotelId: number }) {
  const { t, roomTypeName } = useI18n()
  const endpoint = `/api/my/hotels/${hotelId}/rooms/`
  const [rooms, setRooms] = useState<ManagedRoom[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [galleryId, setGalleryId] = useState<number | null>(null)
  const [adding, setAdding] = useState(false)
  const [notice, setNotice] = useState('')
  const [updatingFeatured, setUpdatingFeatured] = useState(false)
  const [featuredError, setFeaturedError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getJson<ManagedRoom[]>(endpoint, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setRooms(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true)
      })
    return () => controller.abort()
  }, [endpoint])

  function updateRoom(room: ManagedRoom) {
    setRooms((current) => current?.map((item) => item.id === room.id ? room : item) ?? [])
    setEditingId(null)
    setNotice(t('ნომრის ცვლილებები შენახულია.', 'Room changes saved.'))
  }

  async function toggleFeatured(room: ManagedRoom) {
    if (updatingFeatured) return
    setUpdatingFeatured(true)
    setFeaturedError('')
    try {
      const response = await sendWithCsrf(`${endpoint}${room.id}/featured/`, 'PATCH', {
        is_featured: !room.is_featured,
      })
      if (response.status === 401 || response.status === 403) {
        setFeaturedError(t('მონაცემების შესანახად განაახლეთ გვერდი და შეამოწმეთ შესვლა.', 'Please refresh the page and confirm you are signed in.'))
        return
      }
      if (!response.ok) throw new Error('Featured update failed')
      const { is_featured }: { is_featured: boolean } = await response.json()
      setRooms((current) => current?.map((item) => item.id === room.id
        ? { ...item, is_featured }
        : item) ?? [])
    } catch {
      setFeaturedError(t('გამორჩეულის სტატუსი ვერ შეინახა. სცადეთ ხელახლა.', 'Could not update featured status. Please try again.'))
    } finally {
      setUpdatingFeatured(false)
    }
  }

  if (loadFailed) return <p role="alert" className="text-red-700">{t('ნომრების ჩატვირთვა ვერ მოხერხდა.', 'Could not load rooms.')}</p>
  if (!rooms) return <p role="status">{t('ნომრები იტვირთება…', 'Loading rooms…')}</p>

  const editing = rooms.find((room) => room.id === editingId)
  const galleryRoom = rooms.find((room) => room.id === galleryId)

  if (editing || adding || galleryRoom) {
    return (
      <section className="space-y-4">
        <button type="button" className="d-button d-secondary" onClick={() => {
          setEditingId(null)
          setAdding(false)
          setGalleryId(null)
        }}>← {t('ნომრების სია', 'Room list')}</button>
        {galleryRoom ? (
          <>
            <h2 className="text-xl font-semibold">{galleryRoom.name} · {t('გალერეა', 'Gallery')}</h2>
            <OwnerGallery key={galleryRoom.id} endpoint={`${endpoint}${galleryRoom.id}/photos/`} />
          </>
        ) : editing ? (
          <RoomForm key={editing.id} endpoint={`${endpoint}${editing.id}/`} room={editing} onSaved={updateRoom} />
        ) : (
          <RoomForm endpoint={endpoint} onSaved={(room) => {
            setRooms((current) => [...(current ?? []), room])
            setAdding(false)
            setNotice(t('ნომერი დაემატა.', 'Room added.'))
          }} />
        )}
      </section>
    )
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">{t('ნომრები', 'Rooms')}</h2>
        <button type="button" className="d-button" onClick={() => { setNotice(''); setAdding(true) }}>{t('ნომრის დამატება', 'Add room')}</button>
      </div>
      {featuredError && <p role="alert" className="text-sm text-red-700">{featuredError}</p>}
      {notice && <p role="status" className="d-notice">{notice}</p>}
      {rooms.length === 0 ? <p className="d-panel text-sm">{t('ნომრები ჯერ არ გაქვს დამატებული.', 'No rooms added yet.')}</p> : (
        <ul className="space-y-3">
          {rooms.map((room) => (
            <li key={room.id} className="d-panel grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
              {room.photo ? <img src={room.photo} alt="" loading="lazy" className="h-28 w-full rounded-lg object-cover" />
                : <div className="h-28 rounded-lg bg-soft" />}
              <div className="space-y-2 text-sm">
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="text-base font-semibold">№{room.room_number} · {room.name}</h3>
                  <span className={`rounded-md px-2 py-1 text-xs ${room.is_active ? 'bg-soft text-brand' : 'bg-stone-100 text-stone-700'}`}>
                    {room.is_active ? t('აქტიური', 'Active') : t('გამორთულია', 'Paused')}
                  </span>
                </div>
                <p>
                  {roomTypeName(room.room_type, room.room_type_display)} · {room.capacity} {t('სტუმარი', room.capacity === 1 ? 'guest' : 'guests')} · {room.price_per_night} ₾ / {t('ღამე', 'night')}
                </p>
                <label className="flex w-fit items-center gap-2">
                  <input type="checkbox" checked={room.is_featured} disabled={updatingFeatured} className="size-4 accent-brand"
                    onChange={() => void toggleFeatured(room)} /> {t('გამორჩეული ნომერი', 'Featured room')}
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="d-button d-secondary" onClick={() => { setNotice(''); setEditingId(room.id) }}>{t('რედაქტირება', 'Edit')}</button>
                  <button type="button" className="d-button d-secondary" onClick={() => { setNotice(''); setGalleryId(room.id) }}>{t('ფოტოები', 'Photos')}</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function RoomForm({ endpoint, room, onSaved }: {
  endpoint: string
  room?: ManagedRoom
  onSaved: (room: ManagedRoom) => void
}) {
  const { t, roomTypeName } = useI18n()
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [roomType, setRoomType] = useState<RoomType>(room?.room_type ?? 'single')
  const [capacity, setCapacity] = useState(String(room?.capacity ?? 1))

  const fieldLabels: Record<string, string> = {
    room_number: t('ნომრის კოდი', 'Room number'),
    name: t('სახელი', 'Name'),
    name_en: t('სახელი (EN)', 'Name (EN)'),
    room_type: t('ნომრის ტიპი', 'Room type'),
    capacity: t('ტევადობა', 'Capacity'),
    price_per_night: t('ღამის ფასი', 'Nightly rate'),
    photo: t('მთავარი ფოტო', 'Cover photo'),
    description: t('აღწერა', 'Description'),
    description_en: t('აღწერა (EN)', 'Description (EN)'),
  }

  function changeRoomType(value: RoomType) {
    setRoomType(value)
    setCapacity(String(value === room?.room_type ? room.capacity : roomTypes[value].capacity ?? ''))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const form = event.currentTarget
    const data = new FormData(form)
    if (room) {
      const photo = data.get('photo')
      if (photo instanceof File && !photo.name) data.delete('photo')
      if (roomType === room.room_type && Number(capacity) === room.capacity) data.delete('capacity')
      data.set('is_active', String(data.has('is_active')))
    }
    setSubmitting(true)
    setSubmitError('')

    try {
      const response = room
        ? await sendWithCsrf(endpoint, 'PATCH', data)
        : await postWithCsrf(endpoint, data)
      if (response.status === 400) {
        const errors: Record<string, unknown> | null = await response.json().catch(() => null)
        const messages = Object.entries(errors ?? {}).flatMap(([field, value]) =>
          [value].flat()
            .filter((message): message is string => typeof message === 'string')
            .map((message) => fieldLabels[field] ? `${fieldLabels[field]} — ${message}` : message),
        )
        setSubmitError(messages.join(' ') || t('შეამოწმეთ ნომრის მონაცემები.', 'Please check the room details.'))
        return
      }
      if (response.status === 401 || response.status === 403) {
        setSubmitError(t('მონაცემების შესანახად განაახლეთ გვერდი და შეამოწმეთ შესვლა.', 'Please refresh the page and confirm you are signed in.'))
        return
      }
      if (!response.ok) throw new Error('Room save failed')
      const savedRoom: ManagedRoom = await response.json()
      if (!room) {
        form.reset()
        changeRoomType('single')
      }
      onSaved(savedRoom)
    } catch {
      setSubmitError(t('ნომრის შენახვა ვერ მოხერხდა. სცადეთ ხელახლა.', 'Could not save room. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
      <form onSubmit={handleSubmit} encType="multipart/form-data" className="d-panel space-y-3">
        <h4 className="font-semibold">{room ? t('ნომრის რედაქტირება', 'Edit room') : t('ნომრის დამატება', 'Add room')}</h4>
        <fieldset disabled={submitting} className="grid gap-3 lg:grid-cols-2">
          {fields.map(({ name, labelKa, labelEn, maxLength }) => (
            <label key={name} className="space-y-1 text-sm">
              <span>{t(labelKa, labelEn)}</span>
              <input name={name} maxLength={maxLength} defaultValue={room?.[name]} required className={inputClass} />
            </label>
          ))}
          <label className="space-y-1 text-sm">
            <span>{t('ნომრის ტიპი', 'Room type')}</span>
            <select name="room_type" value={roomType} className={inputClass}
              onChange={(event) => changeRoomType(event.currentTarget.value as RoomType)}>
              {(Object.keys(roomTypes) as RoomType[]).map((value) => (
                <option key={value} value={value}>{roomTypeName(value)}</option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('ტევადობა', 'Capacity')}</span>
            <input name="capacity" type="number" min="1" step="1" value={capacity}
              required={!roomTypes[roomType].fixed} readOnly={roomTypes[roomType].fixed}
              onChange={(event) => setCapacity(event.currentTarget.value)} className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('ღამის ფასი (₾)', 'Nightly rate (₾)')}</span>
            <input name="price_per_night" type="number" min="0.01" step="0.01"
              defaultValue={room?.price_per_night} required className={inputClass} />
          </label>
          <label className="space-y-1 text-sm">
            <span>{t('მთავარი ფოტო', 'Cover photo')}</span>
            {room?.photo && <img src={room.photo} alt={t('მიმდინარე მთავარი ფოტო', 'Current cover photo')} className="h-20 w-32 rounded-lg object-cover" />}
            <input name="photo" type="file" accept="image/*" required={!room} className={inputClass} />
            {room && <span className="block text-stone-600">{t('ახალი ფაილი აირჩიე მთავარი ფოტოს შესაცვლელად.', 'Choose a new file to replace the cover photo.')}</span>}
          </label>
          <label className="space-y-1 text-sm lg:col-span-2">
            <span>{t('აღწერა', 'Description')}</span>
            <textarea name="description" rows={3} defaultValue={room?.description} required className={inputClass} />
          </label>
          <details className="rounded-lg border border-surface-border bg-canvas/60 p-3.5 lg:col-span-2">
            <summary className="cursor-pointer text-sm font-medium text-brand">
              {t('ინგლისური ვერსია (არასავალდებულო)', 'English translation (optional)')}
            </summary>
            <div className="mt-3 grid gap-3">
              <label className="space-y-1 text-sm">
                <span>{t('სახელი (EN)', 'Name (EN)')}</span>
                <input name="name_en" maxLength={200} defaultValue={room?.name_en ?? ''} className={inputClass} />
              </label>
              <label className="space-y-1 text-sm">
                <span>{t('აღწერა (EN)', 'Description (EN)')}</span>
                <textarea name="description_en" rows={3} defaultValue={room?.description_en ?? ''} className={inputClass} />
              </label>
            </div>
          </details>
          <label className="flex items-center gap-2 text-sm">
            {room ? (
              <><input type="checkbox" name="is_active" defaultChecked={room.is_active} className="size-4 accent-brand" /> {t('აქტიური ნომერი', 'Active room')}</>
            ) : (
              <><input type="checkbox" name="is_featured" value="true" className="size-4 accent-brand" /> {t('გამორჩეული ნომერი', 'Featured room')}</>
            )}
          </label>
        </fieldset>
        {submitError && <p role="alert" className="text-sm text-red-700">{submitError}</p>}
        <button type="submit" disabled={submitting}
          className="d-button">
          {submitting
            ? t('ინახება…', 'Saving…')
            : room ? t('ცვლილებების შენახვა', 'Save changes') : t('ნომრის დამატება', 'Add room')}
        </button>
      </form>
  )
}
