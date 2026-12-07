import { Link, NavLink, useLocation } from 'react-router'

import { useAuth } from '../lib/authContext'
import { useI18n } from '../lib/i18nContext'

const linkClass =
  'flex min-h-11 items-center rounded-md px-3 text-sm font-medium ' +
  'text-stone-700 hover:bg-[#edf1ec] hover:text-brand focus-visible:outline-2 focus-visible:outline-brand ' +
  'aria-[current=page]:bg-[#edf1ec] aria-[current=page]:text-brand'

export default function SiteHeader() {
  const location = useLocation()
  const { user } = useAuth()
  const { locale, setLocale, t } = useI18n()
  const signedIn = user !== null

  const navigation = [
    { path: '/', label: t('მთავარი', 'Home') },
    { path: '/hotels', label: t('სასტუმროები', 'Hotels') },
    { path: '/rooms', label: t('ნომრები', 'Rooms') },
    { path: '/help', label: t('დახმარება', 'Help') },
  ]

  return (
    <header className="relative z-20 border-b border-stone-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-2.5 px-4 sm:px-6 md:gap-6 lg:px-8">
        <Link to="/" aria-label={t('დარჩი — მთავარი', 'Darchi — Home')}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 text-2xl font-bold leading-none tracking-tight text-ink focus-visible:outline-2 focus-visible:outline-brand">
          <span aria-hidden="true" className="relative h-6 w-6 rounded-sm bg-brand">
            <span className="absolute inset-x-1.5 bottom-0 h-4 rounded-t-full border-2 border-b-0 border-white" />
          </span>
          {t('დარჩი', 'Darchi')}
        </Link>

        <nav aria-label={t('მთავარი ნავიგაცია', 'Main navigation')}
          className="hidden items-center gap-1 border-l border-stone-200 pl-4 md:flex">
          {navigation.map(({ path, label }) => (
            <NavLink key={path} to={path} end={path === '/'} className={linkClass}>{label}</NavLink>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div
            role="group"
            aria-label={t('ენის არჩევა', 'Language switcher')}
            className="inline-flex min-h-11 items-center rounded-lg border border-surface-border bg-canvas p-0.5 text-xs font-semibold"
          >
            <button
              type="button"
              aria-pressed={locale === 'ka'}
              onClick={() => setLocale('ka')}
              className={`min-h-9 rounded-md px-2.5 transition-colors ${
                locale === 'ka' ? 'bg-white text-brand shadow-xs' : 'text-stone-600 hover:text-ink'
              }`}
            >
              KA
            </button>
            <button
              type="button"
              aria-pressed={locale === 'en'}
              onClick={() => setLocale('en')}
              className={`min-h-9 rounded-md px-2.5 transition-colors ${
                locale === 'en' ? 'bg-white text-brand shadow-xs' : 'text-stone-600 hover:text-ink'
              }`}
            >
              EN
            </button>
          </div>

          <Link to={signedIn ? '/profile' : '/login'}
            className="d-button shrink-0">
            {signedIn ? t('პროფილი', 'Profile') : t('შესვლა', 'Sign in')}
          </Link>
        </div>

        <details key={location.key} className="group md:hidden">
          <summary aria-label={t('ნავიგაციის მენიუ', 'Navigation menu')}
            className="flex min-h-11 min-w-11 cursor-pointer list-none items-center justify-center rounded-md border border-stone-300 bg-white hover:border-brand focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="flex w-4 flex-col gap-1 group-open:hidden">
              <span className="h-px w-full bg-ink" />
              <span className="h-px w-full bg-ink" />
              <span className="h-px w-full bg-ink" />
            </span>
            <span aria-hidden="true" className="hidden text-xl leading-none group-open:block">×</span>
          </summary>
          <nav aria-label={t('მობილური ნავიგაცია', 'Mobile navigation')}
            className="absolute inset-x-0 top-full grid gap-1 border-y border-stone-200 bg-white p-4 shadow-sm">
            {navigation.map(({ path, label }) => (
              <NavLink key={path} to={path} end={path === '/'} className={linkClass}>{label}</NavLink>
            ))}
          </nav>
        </details>
      </div>
    </header>
  )
}
