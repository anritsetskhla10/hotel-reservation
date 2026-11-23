export type DateRange = {
  check_in: string
  check_out: string
}

export function countNights({ check_in, check_out }: DateRange): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(check_in) || !/^\d{4}-\d{2}-\d{2}$/.test(check_out)) {
    return 0
  }
  const start = Date.parse(`${check_in}T00:00:00Z`)
  const end = Date.parse(`${check_out}T00:00:00Z`)
  if (Number.isNaN(start) || Number.isNaN(end)) return 0

  const nights = (end - start) / 86_400_000
  return Number.isInteger(nights) && nights > 0 ? nights : 0
}

export function calculateTotal(price: string, nights: number): string {
  const [lari, tetri = ''] = price.split('.')
  const total = (BigInt(lari) * 100n + BigInt(tetri.slice(0, 2).padEnd(2, '0'))) * BigInt(nights)

  return `${total / 100n}.${String(total % 100n).padStart(2, '0')}`
}
