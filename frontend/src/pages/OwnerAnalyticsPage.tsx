import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { getJson } from '../lib/api'
import type { OwnerAnalytics } from '../types/api'

export default function OwnerAnalyticsPage() {
  const [data, setData] = useState<OwnerAnalytics | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getJson<OwnerAnalytics>('/api/bookings/analytics/', controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('ანალიტიკის ჩატვირთვა ვერ მოხერხდა.')
      })
    return () => controller.abort()
  }, [])

  if (error) return <p role="alert" className="d-panel">{error}</p>
  if (!data) return <p role="status" className="d-panel">ანალიტიკა იტვირთება…</p>

  const maxMonthlyRevenue = Math.max(
    1,
    ...data.monthly.map((item) => Number(item.revenue)),
  )

  return (
    <section className="space-y-5">
      <h1 className="d-title">ანალიტიკა</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">ჯამური შემოსავალი</p>
          <p className="text-2xl font-semibold text-brand tabular-nums">{data.total_revenue} ₾</p>
          <p className="text-xs text-stone-500">მომავალი: {data.upcoming_revenue} ₾</p>
        </article>
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">დადასტურებული ჯავშნები</p>
          <p className="text-2xl font-semibold tabular-nums">{data.confirmed_count}</p>
          <p className="text-xs text-stone-500">
            მოლოდინში: {data.pending_count} · გაუქმებული: {data.cancelled_count}
          </p>
        </article>
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">დადასტურების მაჩვენებელი</p>
          <p className="text-2xl font-semibold tabular-nums">
            {data.approval_rate !== null ? `${data.approval_rate}%` : '—'}
          </p>
          <p className="text-xs text-stone-500">სულ მოთხოვნა: {data.total_bookings}</p>
        </article>
        <article className="d-panel space-y-1">
          <p className="text-sm text-stone-600">საშუალო რეიტინგი</p>
          <p className="text-2xl font-semibold tabular-nums">
            {data.average_rating !== null ? `★ ${data.average_rating.toFixed(1)}` : '—'}
          </p>
          <p className="text-xs text-stone-500">{data.reviews_count} შეფასება</p>
        </article>
      </div>

      <section className="d-panel space-y-4">
        <h2 className="text-lg font-semibold">თვიური შემოსავალი (დადასტურებული)</h2>
        {data.monthly.length === 0 ? (
          <p className="text-sm text-stone-600">დადასტურებული ჯავშნები ჯერ არ არის.</p>
        ) : (
          <ul className="space-y-3">
            {data.monthly.map((item) => {
              const percent = Math.max(6, Math.round((Number(item.revenue) / maxMonthlyRevenue) * 100))
              return (
                <li key={item.month} className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium tabular-nums">{item.month}</span>
                    <span className="tabular-nums text-stone-700">
                      <strong>{item.revenue} ₾</strong> · {item.bookings_count} ჯავშანი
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
          <h2 className="text-lg font-semibold">სასტუმროების მიხედვით</h2>
          <Link to="/profile?tab=hotels" className="text-sm font-semibold text-brand underline">
            ჩემი სასტუმროები
          </Link>
        </div>
        {data.top_hotels.length === 0 ? (
          <p className="text-sm text-stone-600">სასტუმრო ჯერ არ გაქვს დამატებული.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-surface-border text-stone-600">
                <tr>
                  <th className="py-2 pr-4 font-medium">სასტუმრო</th>
                  <th className="py-2 pr-4 font-medium">დადასტურებული</th>
                  <th className="py-2 pr-4 font-medium">შემოსავალი</th>
                  <th className="py-2 font-medium">რეიტინგი</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {data.top_hotels.map((hotel) => (
                  <tr key={hotel.id}>
                    <td className="py-2.5 pr-4 font-medium">{hotel.name}</td>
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
