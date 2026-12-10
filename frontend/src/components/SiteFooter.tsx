import { Link } from 'react-router'

import { useI18n } from '../lib/i18nContext'

export default function SiteFooter() {
  const { t } = useI18n()

  const groups = [
    {
      title: t('მოგზაურობა', 'Explore'),
      links: [
        { to: '/hotels', label: t('სასტუმროები', 'Hotels') },
        { to: '/rooms', label: t('ნომრები', 'Rooms') },
        { to: '/about', label: t('ჩვენ შესახებ', 'About us') },
      ],
    },
    {
      title: t('დახმარება', 'Support'),
      links: [
        { to: '/help', label: t('ხშირი კითხვები', 'FAQ & Help') },
        { to: '/contact', label: t('კონტაქტი', 'Contact') },
      ],
    },
    {
      title: t('წესები და პირობები', 'Legal'),
      links: [
        { to: '/terms', label: t('გამოყენების პირობები', 'Terms of Use') },
        { to: '/privacy', label: t('კონფიდენციალურობა', 'Privacy Policy') },
        { to: '/cookies', label: t('ქუქიები', 'Cookies Policy') },
      ],
    },
  ]

  return (
    <footer className="border-t border-surface-border bg-soft text-ink transition-colors">
      <div className="mx-auto max-w-7xl px-4 pb-5 pt-9 sm:px-6 sm:pt-12 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-7 sm:gap-x-8 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="col-span-2 space-y-3 lg:col-span-1">
            <Link to="/" aria-label={t('დარჩი — მთავარი', 'Darchi — Home')}
              className="inline-flex min-h-10 items-center gap-2 text-2xl font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand">
              <span aria-hidden="true" className="relative h-6 w-6 rounded-sm bg-brand">
                <span className="absolute inset-x-1.5 bottom-0 h-4 rounded-t-full border-2 border-b-0 border-white" />
              </span>
              {t('დარჩი', 'Darchi')}
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-stone-600">
              {t(
                'სასტუმროებისა და ნომრების ძებნისა და დაჯავშნის პლატფორმა საქართველოს 10 ქალაქსა და კურორტში.',
                'Hotel and room discovery and booking platform across 10 cities and resorts in Georgia.',
              )}
            </p>
          </div>

          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title} className="space-y-2">
              <h2 className="font-semibold">{group.title}</h2>
              <ul className="text-sm text-stone-700">
                {group.links.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to}
                      className="inline-flex min-h-9 items-center hover:text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <p className="mt-7 border-t border-surface-border pt-4 text-sm text-stone-600">
          © 2026 {t('დარჩი — ყველა უფლება დაცულია', 'Darchi — All rights reserved')}
        </p>
      </div>
    </footer>
  )
}
