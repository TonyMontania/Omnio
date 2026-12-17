// Orders search hits by how well their titles match what was typed, so
// the exact title comes first even when a source ranks by popularity.
// Sources still decide what comes back; this only reorders it, and hits
// that score the same keep the source's own order.

export interface RankQuery {
  /** The words to match, without a year written as "(1997)". */
  text: string
  /** The full query as typed, for titles that end in a number. */
  full: string
  year?: number
  /** True when the year was written in parentheses, so it is meant as a filter. */
  yearExplicit: boolean
}

export interface RankFields {
  titles: (string | null | undefined)[]
  year?: number | string | null
}

/** Lowercase, no accents, punctuation as spaces; letters of any script kept. */
export function normalizeTitle(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export function parseRankQuery(q: string): RankQuery {
  const full = q.trim()
  const paren = full.match(/^(.*\S)\s*\((\d{4})\)\s*$/)
  if (paren && isYear(Number(paren[2]))) return { text: paren[1], full, year: Number(paren[2]), yearExplicit: true }
  const bare = full.match(/^(.*\S)\s+(\d{4})$/)
  if (bare && isYear(Number(bare[2]))) return { text: bare[1], full, year: Number(bare[2]), yearExplicit: false }
  return { text: full, full, yearExplicit: false }
}

function isYear(n: number): boolean {
  return n >= 1900 && n <= new Date().getFullYear() + 5
}

function yearOf(v: RankFields['year']): number | undefined {
  if (v == null) return undefined
  const m = String(v).match(/\d{4}/)
  return m ? Number(m[0]) : undefined
}

/** How one title matches one query string, 0 to 100. */
function titleScore(q: string, title: string): number {
  if (!q || !title) return 0
  if (title === q) return 100
  const qWords = q.split(' ')
  const tWords = title.split(' ')
  // "berserk" against "berserk of gluttony": the query is the start of the title.
  if (title.startsWith(q + ' ')) return 85 - Math.min(20, tWords.length - qWords.length)
  // Writing without spaces (Japanese, Chinese) has no word edges to check.
  if (title.startsWith(q)) return 80 - Math.min(20, (title.length - q.length) / 2)
  if ((' ' + title + ' ').includes(' ' + q + ' ')) return 70 - Math.min(20, tWords.length - qWords.length)
  if (title.includes(q)) return 60
  // Otherwise the share of the typed words the title has.
  const have = new Set(tWords)
  const found = qWords.filter((w) => have.has(w)).length
  if (found === 0) return 0
  const coverage = found / qWords.length
  const extra = Math.min(1, (tWords.length - found) / Math.max(4, tWords.length))
  return Math.round(50 * coverage - 10 * extra)
}

/** 0 to about 125: title match plus a bonus when the year agrees. */
export function matchScore(query: RankQuery, fields: RankFields): number {
  const texts = [normalizeTitle(query.text)]
  if (query.full !== query.text) texts.push(normalizeTitle(query.full))
  let best = 0
  for (const raw of fields.titles) {
    if (!raw) continue
    const title = normalizeTitle(raw)
    for (const q of texts) best = Math.max(best, titleScore(q, title))
  }
  const y = yearOf(fields.year)
  if (query.year && y) {
    if (y === query.year) best += 25
    else if (Math.abs(y - query.year) === 1) best += 10
    else if (query.yearExplicit) best -= 15
  }
  return best
}

/** The hits, best match first; ties keep the order the source gave. */
export function rankHits<T>(hits: T[], query: string, fields: (hit: T) => RankFields): T[] {
  const q = parseRankQuery(query)
  if (!q.text) return hits
  return hits
    .map((hit, i) => ({ hit, i, score: matchScore(q, fields(hit)) }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.hit)
}

/** True when one of the titles is exactly what was typed. */
export function isExactMatch(query: string, titles: RankFields['titles']): boolean {
  const q = parseRankQuery(query)
  const want = new Set([normalizeTitle(q.text), normalizeTitle(q.full)])
  return titles.some((t) => !!t && want.has(normalizeTitle(t)))
}
