type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (nextPage: number) => void
}

export default function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav aria-label="გვერდების ნავიგაცია" className="flex flex-wrap items-center justify-between gap-3 pt-2">
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="d-button d-secondary"
      >
        ← წინა
      </button>
      <p className="text-sm font-medium text-stone-700 tabular-nums">
        გვერდი {page} / {totalPages}
      </p>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="d-button d-secondary"
      >
        შემდეგი →
      </button>
    </nav>
  )
}
