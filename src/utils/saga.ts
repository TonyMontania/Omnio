import type { AnyItem } from '../types'

const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10, l: 50, c: 100 }

function fromRoman(s: string): number | undefined {
  if (!/^[ivxlc]+$/i.test(s)) return undefined
  let n = 0
  const r = s.toLowerCase()
  for (let i = 0; i < r.length; i++) {
    const v = ROMAN[r[i]]
    n += v < (ROMAN[r[i + 1]] ?? 0) ? -v : v
  }
  return n
}

export function sagaNumber(index?: string | number): number | undefined {
  if (index == null) return undefined
  const s = String(index).trim()
  const m = /(\d+(?:[.,]\d+)?)/.exec(s)
  if (m) return Number(m[1].replace(',', '.'))
  const word = s.split(/\s+/).pop() ?? ''
  return fromRoman(word)
}

const sagaKey = (s?: string) => (s ?? '').trim().toLowerCase()

export function sagaBooks(items: AnyItem[], saga?: string): AnyItem[] {
  const key = sagaKey(saga)
  if (!key) return []
  return items
    .filter((i) => i.categoryId === 'libros' && sagaKey(i.saga) === key)
    .sort(compareSaga)
}

export function missingVolumes(books: AnyItem[]): number[] {
  const have = new Set(books.map((b) => sagaNumber(b.sagaIndex)).filter((n): n is number => n != null))
  const whole = [...have].filter(Number.isInteger)
  if (whole.length === 0) return []
  const top = Math.max(...whole)
  if (top > 200) return []
  const out: number[] = []
  for (let n = 1; n <= top; n++) if (!have.has(n)) out.push(n)
  return out
}

export function compareSaga(a: AnyItem, b: AnyItem): number {
  const sa = sagaKey(a.saga)
  const sb = sagaKey(b.saga)
  if (!sa !== !sb) return sa ? -1 : 1
  if (sa !== sb) return sa.localeCompare(sb)
  const na = sagaNumber(a.sagaIndex) ?? Infinity
  const nb = sagaNumber(b.sagaIndex) ?? Infinity
  if (na !== nb) return na - nb
  return (a.releaseDate || a.releaseYear || '').localeCompare(b.releaseDate || b.releaseYear || '') || a.title.localeCompare(b.title)
}
