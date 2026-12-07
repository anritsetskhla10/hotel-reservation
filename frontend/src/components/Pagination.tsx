import { useI18n } from '../lib/i18nContext'

type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (nextPage: number) => void
}

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  const { t } = useI18n()
  if (totalPages <= 1) return null

  return (
    <nav aria-label={t('გვერდების ნავიგაცია', 'Pagination')} className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="d-button d-secondary"
      >
        {t('← წინა', '← Previous')}
      </button>
      <p className="text-sm font-medium text-stone-700 tabular-nums">
        {t(`გვერდი ${page} / ${totalPages}`, `Page ${page} of ${totalPages}`)}
      </p>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="d-button d-secondary"
      >
        {t('შემდეგი →', 'Next →')}
      </button>
    </nav>
  )
}
