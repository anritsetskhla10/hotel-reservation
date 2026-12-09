import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { getJson } from '../lib/api'
import { useI18n } from '../lib/i18nContext'
import type { OwnerAnalytics } from '../types/api'

export default function OwnerAnalyticsPage() {
  const { t, localized } = useI18n()
  const [data, setData] = useState<OwnerAnalytics | null>(null)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getJson<OwnerAnalytics>('/api/bookings/analytics/', controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setHasError(true)
      })
    return () => controller.abort()
  }, [])

  if (hasError) return <p role="alert" className="d-panel">{t('ანალიტიკის ჩატვირთვა ვერ მოხერხდა.', 'Could not load analytics.')}</p>
  if (!data) return <p role="status" className="d-panel">{t('ანალიტიკა იტვირთება…', 'Loading analytics…')}</p>

  const maxMonthlyRevenue = Math.max(
    1,
    ...data.monthly.map((item) => Number(item.revenue)),
  )

  return (
    <section className="space-y-5">
      <h1 className="d-title">{t('ანალიტიკა', 'Analytics')}</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">{t('ჯამური შემოსავალი', 'Total revenue')}</p>
          <p className="text-2xl font-semibold text-brand tabular-nums">{data.total_revenue} ₾</p>
          <p className="text-xs text-stone-500">{t('მომავალი:', 'Upcoming:')} {data.upcoming_revenue} ₾</p>
        </article>
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">{t('დადასტურებული ჯავშნები', 'Confirmed bookings')}</p>
          <p className="text-2xl font-semibold tabular-nums">{data.confirmed_count}</p>
          <p className="text-xs text-stone-500">
            {t('მოლოდინში:', 'Pending:')} {data.pending_count} · {t('გაუქმებული:', 'Cancelled:')} {data.cancelled_count}
          </p>
        </article>
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">{t('დადასტურების მაჩვენებელი', 'Approval rate')}</p>
          <p className="text-2xl font-semibold tabular-nums">
            {data.approval_rate !== null ? `${data.approval_rate}%` : '—'}
          </p>
          <p className="text-xs text-stone-500">{t('სულ მოთხოვნა:', 'Total requests:')} {data.total_bookings}</p>
        </article>
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">{t('საშუალო რეიტინგი', 'Average rating')}</p>
          <p className="text-2xl font-semibold tabular-nums">
            {data.average_rating !== null ? `★ ${data.average_rating.toFixed(1)}` : '—'}
          </p>
          <p className="text-xs text-stone-500">
            {data.reviews_count} {t('შეფასება', data.reviews_count === 1 ? 'review' : 'reviews')}
          </p>
        </article>
      </div>

      <section className="d-panel space-y-4">
        <h2 className="text-lg font-semibold">{t('თვიური შემოსავალი (დადასტურებული)', 'Monthly revenue (confirmed)')}</h2>
        {data.monthly.length === 0 ? (
          <p className="text-sm text-stone-600">{t('დადასტურებული ჯავშნები ჯერ არ არის.', 'No confirmed bookings yet.')}</p>
        ) : (
          <ul className="space-y-3">
            {data.monthly.map((item) => {
              const percent = Math.max(6, Math.round((Number(item.revenue) / maxMonthlyRevenue) * 100))
              return (
                <li key={item.month} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium tabular-nums">{item.month}</span>
                    <span className="tabular-nums text-stone-700">
                      <strong>{item.revenue} ₾</strong> · {item.bookings_count} {t('ჯავშანი', item.bookings_count === 1 ? 'booking' : 'bookings')}
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-soft">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="d-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">{t('სასტუმროების მიხედვით', 'Performance by hotel')}</h2>
          <Link to="/profile?tab=hotels" className="text-sm font-semibold text-brand underline">
            {t('ჩემი სასტუმროები', 'My hotels')}
          </Link>
        </div>
        {data.top_hotels.length === 0 ? (
          <p className="text-sm text-stone-600">{t('სასტუმრო ჯერ არ გაქვს დამატებული.', 'You have not listed any hotels yet.')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border text-stone-600">
                <tr>
                  <th className="py-2 pr-4 font-medium">{t('სასტუმრო', 'Hotel')}</th>
                  <th className="py-2 pr-4 font-medium">{t('დადასტურებული', 'Confirmed')}</th>
                  <th className="py-2 pr-4 font-medium">{t('შემოსავალი', 'Revenue')}</th>
                  <th className="py-2 font-medium">{t('რეიტინგი', 'Rating')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data.top_hotels.map((hotel) => (
                  <tr key={hotel.id}>
                    <td className="py-2.5 pr-4 font-medium">{localized(hotel.name, hotel.name_en)}</td>
                    <td className="py-2.5 pr-4 tabular-nums">{hotel.confirmed_count}</td>
                    <td className="py-2.5 pr-4 font-semibold tabular-nums">{hotel.revenue} ₾</td>
                    <td className="py-2.5 tabular-nums">
                      {hotel.average_rating !== null
                        ? `★ ${hotel.average_rating.toFixed(1)} (${hotel.reviews_count})`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  )
}
