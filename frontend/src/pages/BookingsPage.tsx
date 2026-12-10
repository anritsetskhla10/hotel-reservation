import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'

import BookingCard from '../components/BookingCard'
import { todayInTbilisi } from '../lib/bookingDates'
import { getJson, postWithCsrf } from '../lib/api'
import { useI18n } from '../lib/i18nContext'
import type { Booking, City, Review } from '../types/api'

const views = [
  ['upcoming', 'მომავალი', 'Upcoming'],
  ['pending', 'მოლოდინში', 'Pending'],
  ['history', 'ისტორია', 'History'],
] as const

export default function BookingsPage() {
  const { locale, t, cityName, formatDate } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  const selected = views.find(([key]) => key === searchParams.get('status'))?.[0] ?? 'upcoming'
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [hasError, setHasError] = useState(false)
  const [needsLogin, setNeedsLogin] = useState(false)
  const [cities, setCities] = useState<City[]>([])
  const [cityId, setCityId] = useState('')
  const [cityLoadFailed, setCityLoadFailed] = useState(false)
  const [cancellingId, setCancellingId] = useState<number | null>(null)
  const [cancelError, setCancelError] = useState('')
  const [notice, setNotice] = useState('')
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [reviewingId, setReviewingId] = useState<number | null>(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewError, setReviewError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    getJson<City[]>('/api/cities/', controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setCities(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCityLoadFailed(true)
        }
      })

    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const query = cityId
      ? `?${new URLSearchParams({ city: cityId })}`
      : ''

    getJson<Booking[]>(`/api/bookings/${query}`, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setBookings(data)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        if (error instanceof Error && ['HTTP 401', 'HTTP 403'].includes(error.message)) {
          setNeedsLogin(true)
        } else {
          setHasError(true)
        }
      })

    return () => controller.abort()
  }, [cityId])

  async function handleCancel(bookingId: number) {
    if (cancellingId !== null) return

    setCancellingId(bookingId)
    setCancelError('')
    setNotice('')

    try {
      const response = await postWithCsrf(
        `/api/bookings/${bookingId}/cancel/`,
        {},
      )

      if (response.status === 409) {
        const data: { detail?: string } | null = await response.json().catch(() => null)
        setCancelError(data?.detail || t('ამ ჯავშნის გაუქმება შეუძლებელია.', 'This booking cannot be cancelled.'))
        const query = cityId ? `?${new URLSearchParams({ city: cityId })}` : ''
        getJson<Booking[]>(`/api/bookings/${query}`)
          .then((fresh) => setBookings(fresh))
          .catch(() => { /* სიის განახლება არასავალდებულოა */ })
        return
      }

      if (!response.ok) {
        setCancelError(t('ჯავშნის გაუქმება ვერ მოხერხდა. სცადეთ ხელახლა.', 'Could not cancel booking. Please try again.'))
        return
      }

      const updatedBooking: Booking = await response.json()
      setConfirmId(null)
      setNotice(t('ჯავშანი გაუქმდა. ჩანაწერი ისტორიაშია.', 'Booking cancelled. Moved to history.'))
      selectStatus('history')

      setBookings((current) =>
        current?.map((booking) =>
          booking.id === updatedBooking.id ? updatedBooking : booking,
        ) ?? null,
      )
    } catch {
      setCancelError(t('სერვერთან დაკავშირება ვერ მოხერხდა.', 'Could not connect to the server.'))
    } finally {
      setCancellingId(null)
    }
  }

  function selectStatus(status: typeof views[number][0]) {
    const params = new URLSearchParams(searchParams)
    if (status === 'upcoming') params.delete('status')
    else params.set('status', status)
    setSearchParams(params)
  }

  async function handleReviewSubmit(event: FormEvent<HTMLFormElement>, bookingId: number) {
    event.preventDefault()
    if (submittingReview) return
    const formData = new FormData(event.currentTarget)
    setSubmittingReview(true)
    setReviewError('')
    setNotice('')

    try {
      const response = await postWithCsrf(`/api/bookings/${bookingId}/review/`, {
        rating: reviewRating,
        comment: String(formData.get('comment') ?? '').trim(),
      })

      if (response.status === 400 || response.status === 409) {
        const data: { detail?: string } | null = await response.json().catch(() => null)
        setReviewError(data?.detail || t('შეფასების დამატება ვერ მოხერხდა.', 'Could not submit review.'))
        return
      }
      if (!response.ok) throw new Error('Review create failed')

      const created: Review = await response.json()
      setReviewingId(null)
      setReviewRating(5)
      setNotice(t('შეფასება წარმატებით დაემატა. გმადლობთ!', 'Review submitted successfully. Thank you!'))
      setBookings((current) =>
        current?.map((booking) =>
          booking.id === bookingId
            ? { ...booking, has_review: true, review_rating: created.rating }
            : booking,
        ) ?? null,
      )
    } catch {
      setReviewError(t('შეფასების გაგზავნა ვერ მოხერხდა. სცადეთ ხელახლა.', 'Could not submit review. Please try again.'))
    } finally {
      setSubmittingReview(false)
    }
  }

  const today = todayInTbilisi()
  const visibleBookings = bookings?.filter((booking) => {
    if (selected === 'pending') return booking.status === 'pending' && booking.check_out > today
    if (selected === 'upcoming') return booking.status === 'confirmed' && booking.check_out > today
    return booking.status === 'cancelled' || booking.status === 'rejected' || booking.check_out <= today
  })

  return (
    <section className="min-w-0 space-y-4">
      <h1 className="d-title">{t('ჩემი ჯავშნები', 'My bookings')}</h1>
      {needsLogin ? <Link to="/login" className="d-button">{t('შედი ანგარიშში', 'Sign in')}</Link> : (
        <div className="d-panel flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('ჯავშნის სტატუსი', 'Booking status')}>
            {views.map(([key, labelKa, labelEn]) => (
              <button key={key} type="button" aria-pressed={selected === key}
                className="d-button d-secondary aria-pressed:border-brand aria-pressed:bg-soft" disabled={cancellingId !== null}
                onClick={() => { setConfirmId(null); setNotice(''); setCancelError(''); selectStatus(key) }}>
                {t(labelKa, labelEn)}
              </button>
            ))}
          </div>
          <label className="block w-full space-y-1 text-sm font-medium sm:w-44">
            <span>{t('ქალაქი', 'City')}</span>
            <select className="d-control" value={cityId} disabled={cancellingId !== null}
              onChange={(event) => {
                setBookings(null)
                setHasError(false)
                setNotice('')
                setCancelError('')
                setConfirmId(null)
                setCityId(event.target.value)
              }}>
              <option value="">{t('ყველა ქალაქი', 'All cities')}</option>
              {cities.map((city) => <option key={city.id} value={city.id}>{cityName(city.name)}</option>)}
            </select>
          </label>
        </div>
      )}
      {cityLoadFailed && <p role="alert" className="text-sm text-red-700">{t('ქალაქების ჩატვირთვა ვერ მოხერხდა.', 'Could not load cities.')}</p>}
      {hasError && <p role="alert" className="d-panel">{t('ჯავშნების ჩატვირთვა ვერ მოხერხდა.', 'Could not load bookings.')}</p>}
      {notice && <p role="status" className="d-notice">{notice}</p>}
      {!needsLogin && !hasError && !bookings && <p role="status" className="d-panel">{t('ჯავშნები იტვირთება…', 'Loading bookings…')}</p>}
      {visibleBookings?.length === 0 && <p className="d-panel text-stone-600">{t('ამ განყოფილებაში ჯავშანი არ არის.', 'No bookings in this section.')}</p>}
      {visibleBookings?.map((booking) => (
        <BookingCard key={booking.id} booking={booking}>
          {booking.status === 'confirmed' && (
            <div>
              <a
                href={`/api/bookings/${booking.id}/voucher/?lang=${locale}`}
                download={`darchi-booking-${booking.id}.pdf`}
                className="d-button d-secondary"
              >
                {t('PDF ქვითარი', 'Download PDF voucher')}
              </a>
            </div>
          )}
          {(booking.status === 'confirmed' || booking.status === 'pending') && booking.check_in > today && (
            <div className="space-y-2">
              {confirmId === booking.id ? (
                <>
                  <p className="text-sm">
                    {t(
                      `გაუქმდეს ${formatDate(booking.check_in)} – ${formatDate(booking.check_out)} ჯავშანი?`,
                      `Cancel booking for ${formatDate(booking.check_in)} – ${formatDate(booking.check_out)}?`,
                    )}
                  </p>
                  {cancelError && <p role="alert" className="text-sm text-red-700">{cancelError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="d-button d-secondary border-red-200 text-red-700"
                      disabled={cancellingId !== null} onClick={() => void handleCancel(booking.id)}>
                      {cancellingId === booking.id ? t('უქმდება…', 'Cancelling…') : t('გაუქმების დადასტურება', 'Confirm cancellation')}
                    </button>
                    <button type="button" className="d-button d-secondary" disabled={cancellingId !== null}
                      onClick={() => { setConfirmId(null); setCancelError('') }}>{t('დატოვება', 'Keep booking')}</button>
                  </div>
                </>
              ) : (
                <button type="button" className="d-button d-secondary" disabled={cancellingId !== null}
                  onClick={() => { setConfirmId(booking.id); setCancelError('') }}>{t('ჯავშნის გაუქმება', 'Cancel booking')}</button>
              )}
            </div>
          )}
          {booking.status === 'confirmed' && booking.check_out <= today && (
            <div className="border-t border-surface-border pt-3">
              {booking.has_review ? (
                <p className="inline-flex items-center gap-1.5 rounded-md bg-soft px-2.5 py-1 text-xs font-semibold text-brand">
                  <span aria-hidden="true">★</span> {t(`შეფასებულია (${booking.review_rating}/5)`, `Reviewed (${booking.review_rating}/5)`)}
                </p>
              ) : reviewingId === booking.id ? (
                <form onSubmit={(event) => void handleReviewSubmit(event, booking.id)} className="space-y-3">
                  <div className="space-y-1">
                    <span className="block text-sm font-medium">{t('შეფასება (1–5)', 'Rating (1–5)')}</span>
                    <div className="flex gap-1.5" role="group" aria-label={t('ვარსკვლავების არჩევა', 'Select rating')}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-pressed={reviewRating === star}
                          onClick={() => setReviewRating(star)}
                          className={`min-h-10 min-w-10 rounded-lg border text-sm font-semibold ${
                            star <= reviewRating
                              ? 'border-brand bg-soft text-brand'
                              : 'border-stone-300 bg-surface text-stone-500'
                          }`}
                        >
                          ★ {star}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="block space-y-1 text-sm">
                    <span>{t('კომენტარი (არასავალდებულო)', 'Comment (optional)')}</span>
                    <textarea
                      name="comment"
                      rows={3}
                      maxLength={1500}
                      placeholder={t('გაუზიარე შთაბეჭდილება სხვა სტუმრებს…', 'Share your stay experience with other guests…')}
                      disabled={submittingReview}
                      className="d-control"
                    />
                  </label>
                  {reviewError && <p role="alert" className="text-sm text-red-700">{reviewError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={submittingReview} className="d-button">
                      {submittingReview ? t('იგზავნება…', 'Submitting…') : t('შეფასების გაგზავნა', 'Submit review')}
                    </button>
                    <button
                      type="button"
                      disabled={submittingReview}
                      onClick={() => { setReviewingId(null); setReviewError('') }}
                      className="d-button d-secondary"
                    >
                      {t('გაუქმება', 'Cancel')}
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="d-button d-secondary"
                  onClick={() => { setReviewingId(booking.id); setReviewRating(5); setReviewError('') }}
                >
                  {t('★ შეფასების დატოვება', '★ Leave a review')}
                </button>
              )}
            </div>
          )}
        </BookingCard>
      ))}
    </section>
  )
}
