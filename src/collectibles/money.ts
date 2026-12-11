// Prices in the collection libraries: typed as plain numbers with an
// optional ISO currency, shown in the interface language.

import { locale } from '../i18n'

/** "45.5" → 45.5; anything else → null. */
export function parsePrice(value: string | undefined): number | null {
  if (!value) return null
  const n = Number(value.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** A price for display: "$45.00", "4.500 ¥", or the bare number without a currency. */
export function formatPrice(value: string | undefined, currency: string | undefined): string | null {
  const n = parsePrice(value)
  if (n == null) return null
  const code = currency?.trim().toUpperCase()
  if (code && /^[A-Z]{3}$/.test(code)) {
    try {
      return new Intl.NumberFormat(locale(), { style: 'currency', currency: code }).format(n)
    } catch {
      return `${n.toLocaleString(locale())} ${code}`
    }
  }
  return n.toLocaleString(locale(), { maximumFractionDigits: 2 })
}

/** Sum of prices per currency (items without one go under ""). */
export function totalsByCurrency(entries: { value?: string; currency?: string; times?: number }[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const e of entries) {
    const n = parsePrice(e.value)
    if (n == null) continue
    const code = e.currency?.trim().toUpperCase() ?? ''
    out.set(code, (out.get(code) ?? 0) + n * (e.times ?? 1))
  }
  return out
}
