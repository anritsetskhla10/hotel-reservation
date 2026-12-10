import { useId, useState, type ReactNode } from 'react'

import { useI18n } from '../lib/i18nContext'

export default function FilterSidebar({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()

  return (
    <aside aria-label={t('ფილტრები', 'Filters')}
      className="self-start rounded-xl border border-surface-border bg-surface lg:sticky lg:top-5 lg:max-h-[calc(100dvh-2.5rem)] lg:overflow-y-auto">
      <h2 className="hidden px-4 pt-4 font-semibold lg:block">{t('ფილტრები', 'Filters')}</h2>
      <button type="button" aria-expanded={expanded} aria-controls={panelId}
        onClick={() => setExpanded((current) => !current)}
        className="flex min-h-12 w-full items-center justify-between gap-3 px-4 text-left font-medium focus-visible:outline-2 focus-visible:outline-brand lg:hidden">
        {t('ფილტრები', 'Filters')}
        <span aria-hidden="true" className="text-lg">{expanded ? '−' : '+'}</span>
      </button>
      <div id={panelId} className={`${expanded ? 'block' : 'hidden'} p-4 lg:block`}>
        {children}
      </div>
    </aside>
  )
}
