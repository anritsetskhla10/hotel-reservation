export function CardGridSkeleton({
  count = 6,
  label,
  columnsClass = 'grid gap-5 sm:grid-cols-2 xl:grid-cols-3',
}: {
  count?: number
  label: string
  columnsClass?: string
}) {
  return (
    <div role="status" aria-live="polite" className={columnsClass}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="animate-pulse overflow-hidden rounded-xl border border-surface-border bg-surface"
        >
          <div className="aspect-4/3 bg-stone-200/80" />
          <div className="space-y-3 p-4 sm:p-5">
            <div className="h-3.5 w-24 rounded bg-stone-200/80" />
            <div className="h-5 w-3/4 rounded bg-stone-200" />
            <div className="h-3.5 w-full rounded bg-stone-200/70" />
            <div className="h-3.5 w-2/3 rounded bg-stone-200/70" />
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-surface-border bg-canvas p-3">
            <div className="h-10 rounded-md bg-stone-200/70" />
            <div className="h-10 rounded-md bg-stone-200" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function DetailPageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="animate-pulse space-y-6">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-2.5">
        <div className="h-4 w-32 rounded bg-stone-200/80" />
        <div className="h-8 w-2/5 rounded bg-stone-200" />
        <div className="h-4 w-1/3 rounded bg-stone-200/70" />
      </div>
      <div aria-hidden="true" className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="aspect-video rounded-xl bg-stone-200/80" />
        <div className="space-y-3 rounded-xl border border-surface-border bg-surface p-5">
          <div className="h-6 w-40 rounded bg-stone-200" />
          <div className="h-4 w-full rounded bg-stone-200/70" />
          <div className="h-4 w-11/12 rounded bg-stone-200/70" />
          <div className="h-4 w-3/4 rounded bg-stone-200/70" />
          <div className="pt-2">
            <div className="h-11 w-36 rounded-lg bg-stone-200" />
          </div>
        </div>
      </div>
    </div>
  )
}
