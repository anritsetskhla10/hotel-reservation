import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'

import { getJson, postWithCsrf, sendWithCsrf } from '../lib/api'
import { useAuth } from '../lib/authContext'
import BookingCard from '../components/BookingCard'
import { todayInTbilisi } from '../lib/bookingDates'
import type { AuthUser, Booking } from '../types/api'
import BookingsPage from './BookingsPage'
import FavoritesPage from './FavoritesPage'
import MyHotelsPage from './MyHotelsPage'
import IncomingBookingsPage from './IncomingBookingsPage'
import OwnerAnalyticsPage from './OwnerAnalyticsPage'

const sections = [
  ['', 'მიმოხილვა'],
  ['bookings', 'ჩემი ჯავშნები'],
  ['favorites', 'რჩეულები'],
  ['hotels', 'ჩემი სასტუმროები'],
  ['incoming', 'შემოსული მოთხოვნები'],
  ['analytics', 'ანალიტიკა'],
  ['account', 'პირადი ინფორმაცია'],
] as const

export default function ProfilePage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user: profile, loading, error: authError, refreshAuth, clearAuth } = useAuth()
  const requestedTab = searchParams.get('tab') ?? ''
  const tab = sections.find(([key]) => key === requestedTab)?.[0] ?? ''
  const [logoutError, setLogoutError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  const needsLogin = !loading && !authError && !profile
  const error = authError ? 'პროფილის ჩატვირთვა ვერ მოხერხდა.' : ''

  async function handleLogout() {
    if (loggingOut) return

    setLoggingOut(true)
    setLogoutError('')

    try {
      const response = await postWithCsrf('/api/auth/logout/', {})

      if (!response.ok && response.status !== 401 && response.status !== 403) {
        throw new Error('Logout failed')
      }

      clearAuth()
      navigate('/login', { replace: true })
    } catch {
      setLogoutError('გამოსვლა ვერ მოხერხდა. სცადეთ ხელახლა.')
    } finally {
      setLoggingOut(false)
    }
  }

  const fullName = profile
    ? `${profile.first_name} ${profile.last_name}`.trim() || profile.username
    : ''

  if (!profile) {
    return (
      <main className="mx-auto max-w-lg px-4 py-12">
        <section className="d-panel space-y-4">
          <h1 className="d-title">ჩემი პროფილი</h1>
          {needsLogin ? <Link to="/login" className="d-button">შედი ანგარიშში</Link>
            : error ? <p role="alert">{error}</p> : <p role="status">პროფილი იტვირთება…</p>}
        </section>
      </main>
    )
  }

  const initials = fullName.split(/\s+/).slice(0, 2).map((word) => word[0]).join('')

  return (
    <main className="mx-auto grid max-w-7xl items-start gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:px-8 lg:py-9">
      <aside className="d-panel space-y-3 lg:sticky lg:top-5">
        <div className="flex items-center gap-3 border-b border-surface-border pb-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-soft font-semibold text-brand" aria-hidden="true">{initials}</span>
          <p className="min-w-0 wrap-break-word font-semibold">{fullName}</p>
        </div>
        <nav aria-label="პროფილის ნავიგაცია" className="grid grid-cols-2 gap-1 lg:grid-cols-1">
          {sections.map(([key, label]) => (
            <Link key={key} to={key ? `/profile?tab=${key}` : '/profile'}
              aria-current={tab === key ? 'page' : undefined}
              className="flex min-h-11 items-center rounded-md px-2.5 text-sm font-medium hover:bg-soft aria-[current=page]:bg-soft aria-[current=page]:font-semibold aria-[current=page]:text-brand">
              {label}
            </Link>
          ))}
        </nav>
        <button type="button" onClick={() => void handleLogout()} disabled={loggingOut} className="d-button d-secondary w-full">
          {loggingOut ? 'გამოსვლა მიმდინარეობს…' : 'გამოსვლა'}
        </button>
        {logoutError && <p role="alert" className="text-sm text-red-700">{logoutError}</p>}
      </aside>
      <div className="min-w-0 space-y-5">
        {tab === 'bookings' ? <BookingsPage />
          : tab === 'favorites' ? <FavoritesPage />
          : tab === 'hotels' ? <MyHotelsPage />
          : tab === 'incoming' ? <IncomingBookingsPage />
          : tab === 'analytics' ? <OwnerAnalyticsPage />
          : tab === 'account' ? (
            <AccountSettings
              key={`${profile.id}:${profile.email}:${profile.phone}`}
              profile={profile}
              onUpdated={() => void refreshAuth()}
            />
          ) : <ProfileOverview name={profile.first_name || profile.username} />}
      </div>
    </main>
  )
}

function ProfileOverview({ name }: { name: string }) {
  const [bookings, setBookings] = useState<Booking[] | null>(null)
  const [incoming, setIncoming] = useState<Booking[] | null>(null)
  const [bookingError, setBookingError] = useState(false)
  const [incomingError, setIncomingError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    getJson<Booking[]>('/api/bookings/', controller.signal)
      .then((data) => { if (!controller.signal.aborted) setBookings(data) })
      .catch(() => { if (!controller.signal.aborted) setBookingError(true) })
    getJson<Booking[]>('/api/bookings/incoming/', controller.signal)
      .then((data) => { if (!controller.signal.aborted) setIncoming(data) })
      .catch(() => { if (!controller.signal.aborted) setIncomingError(true) })
    return () => controller.abort()
  }, [])

  const today = todayInTbilisi()
  const nextBooking = bookings?.filter((item) => item.status === 'confirmed' && item.check_out > today)
    .sort((a, b) => a.check_in.localeCompare(b.check_in))[0]
  const pending = bookings?.filter((item) => item.status === 'pending' && item.check_out > today).length ?? 0
  const awaiting = incoming?.filter((item) => item.status === 'pending').length

  return (
    <>
      <h1 className="d-title">გამარჯობა, {name}</h1>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">უახლოესი ჯავშანი</h2>
          {bookingError ? <p role="alert" className="d-panel">ჯავშნები ვერ ჩაიტვირთა.</p>
            : !bookings ? <p role="status" className="d-panel">ჯავშნები იტვირთება…</p>
            : nextBooking ? <BookingCard booking={nextBooking} />
            : <p className="d-panel text-stone-600">მომავალი დადასტურებული ჯავშანი ჯერ არ გაქვს.</p>}
          <Link to="/profile?tab=bookings" className="d-button d-secondary">ჩემი ჯავშნების ნახვა</Link>
        </section>
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">სასტუმროს მართვა</h2>
          <div className="d-panel space-y-3">
            {incomingError ? <p role="alert">შემოსული მოთხოვნები ვერ ჩაიტვირთა.</p>
              : awaiting === undefined ? <p role="status">მოთხოვნები იტვირთება…</p>
              : <p className="font-medium">{awaiting ? `${awaiting} მოთხოვნა ელოდება პასუხს` : 'უპასუხო მოთხოვნები არ გაქვს.'}</p>}
            <Link to="/profile?tab=incoming" className="block text-sm font-semibold text-brand underline">შემოსული მოთხოვნების ნახვა</Link>
            <Link to="/profile?tab=hotels" className="block text-sm font-semibold text-brand underline">ჩემი სასტუმროები</Link>
          </div>
        </section>
      </div>
      {pending > 0 && <p className="d-notice">{pending} შენი მოთხოვნა მოლოდინშია. <Link to="/profile?tab=bookings&status=pending" className="font-semibold text-brand underline">სტატუსის ნახვა</Link></p>}
    </>
  )
}

function firstErrorMessage(payload: Record<string, unknown> | null, fallback: string) {
  const messages = Object.values(payload ?? {})
    .flat()
    .filter((value): value is string => typeof value === 'string')
  return messages.join(' ') || fallback
}

function AccountSettings({
  profile,
  onUpdated,
}: {
  profile: AuthUser
  onUpdated: () => void
}) {
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [profileNotice, setProfileNotice] = useState('')

  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState('')
  const [passwordNotice, setPasswordNotice] = useState('')

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingProfile) return
    const formData = new FormData(event.currentTarget)
    setSavingProfile(true)
    setProfileError('')
    setProfileNotice('')

    try {
      const response = await sendWithCsrf('/api/auth/me/', 'PATCH', {
        first_name: String(formData.get('first_name') ?? '').trim(),
        last_name: String(formData.get('last_name') ?? '').trim(),
        email: String(formData.get('email') ?? '').trim(),
        phone: String(formData.get('phone') ?? '').trim(),
      })

      if (response.status === 400) {
        const errors: Record<string, unknown> | null = await response.json().catch(() => null)
        setProfileError(firstErrorMessage(errors, 'შეამოწმეთ პირადი მონაცემები.'))
        return
      }
      if (!response.ok) throw new Error('Profile update failed')

      setProfileNotice('პირადი ინფორმაცია განახლდა.')
      onUpdated()
    } catch {
      setProfileError('მონაცემების განახლება ვერ მოხერხდა. სცადეთ ხელახლა.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingPassword) return
    const form = event.currentTarget
    const formData = new FormData(form)
    const currentPassword = String(formData.get('current_password') ?? '')
    const newPassword = String(formData.get('new_password') ?? '')
    const newPasswordConfirm = String(formData.get('new_password_confirm') ?? '')

    setPasswordError('')
    setPasswordNotice('')

    if (newPassword !== newPasswordConfirm) {
      setPasswordError('ახალი პაროლები ერთმანეთს არ ემთხვევა.')
      return
    }

    setSavingPassword(true)
    try {
      const response = await postWithCsrf('/api/auth/password/', {
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirm: newPasswordConfirm,
      })

      if (response.status === 400) {
        const errors: Record<string, unknown> | null = await response.json().catch(() => null)
        setPasswordError(firstErrorMessage(errors, 'შეამოწმეთ პაროლის ველები.'))
        return
      }
      if (!response.ok) throw new Error('Password change failed')

      form.reset()
      setPasswordNotice('პაროლი წარმატებით შეიცვალა.')
    } catch {
      setPasswordError('პაროლის შეცვლა ვერ მოხერხდა. სცადეთ ხელახლა.')
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="d-title">პირადი ინფორმაცია</h1>

      <form onSubmit={handleProfileSubmit} className="d-panel space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">ანგარიშის მონაცემები</h2>
          <p className="text-sm text-stone-600">მომხმარებელი: <strong>{profile.username}</strong></p>
        </div>
        <fieldset disabled={savingProfile} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span>სახელი</span>
            <input name="first_name" maxLength={150} defaultValue={profile.first_name} required className="d-control" />
          </label>
          <label className="space-y-1 text-sm">
            <span>გვარი</span>
            <input name="last_name" maxLength={150} defaultValue={profile.last_name} required className="d-control" />
          </label>
          <label className="space-y-1 text-sm">
            <span>ელფოსტა</span>
            <input name="email" type="email" maxLength={254} defaultValue={profile.email} required className="d-control" />
          </label>
          <label className="space-y-1 text-sm">
            <span>ტელეფონი</span>
            <input name="phone" type="tel" maxLength={20} defaultValue={profile.phone} required className="d-control" />
          </label>
        </fieldset>
        {profileError && <p role="alert" className="text-sm text-red-700">{profileError}</p>}
        {profileNotice && <p role="status" className="d-notice">{profileNotice}</p>}
        <button type="submit" disabled={savingProfile} className="d-button">
          {savingProfile ? 'ინახება…' : 'ცვლილებების შენახვა'}
        </button>
      </form>

      <form onSubmit={handlePasswordSubmit} className="d-panel space-y-4">
        <h2 className="text-lg font-semibold">პაროლის შეცვლა</h2>
        <fieldset disabled={savingPassword} className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-sm sm:col-span-2">
            <span>მიმდინარე პაროლი</span>
            <input name="current_password" type="password" autoComplete="current-password" required className="d-control" />
          </label>
          <label className="space-y-1 text-sm">
            <span>ახალი პაროლი</span>
            <input name="new_password" type="password" autoComplete="new-password" required className="d-control" />
          </label>
          <label className="space-y-1 text-sm">
            <span>გაიმეორეთ ახალი პაროლი</span>
            <input name="new_password_confirm" type="password" autoComplete="new-password" required className="d-control" />
          </label>
        </fieldset>
        {passwordError && <p role="alert" className="text-sm text-red-700">{passwordError}</p>}
        {passwordNotice && <p role="status" className="d-notice">{passwordNotice}</p>}
        <button type="submit" disabled={savingPassword} className="d-button d-secondary">
          {savingPassword ? 'იცვლება…' : 'პაროლის განახლება'}
        </button>
      </form>
    </div>
  )
}

