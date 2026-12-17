import type { VnTranslation } from '../types'

export interface VndbRelease {
  id: string
  title: string
  released?: string
  official?: boolean
  patch?: boolean
  languages?: { lang: string; main?: boolean; mtl?: boolean }[]
  vns?: { id: string; rtype?: 'complete' | 'partial' | 'trial' }[]
}

function rank(t: VnTranslation): number {
  const kind = t.status === 'official' ? 3 : t.status === 'fan' ? 2 : 1
  return (t.upcoming ? 0 : 100) + (t.partial ? 0 : 10) + kind
}

export function translationsFrom(releases: VndbRelease[], vnId: string, original?: string, today = new Date().toISOString().slice(0, 10)): VnTranslation[] {
  const best = new Map<string, VnTranslation>()
  for (const r of releases) {
    const rtype = r.vns?.find((v) => v.id === vnId)?.rtype ?? 'complete'
    if (rtype === 'trial') continue
    const date = r.released && /^\d{4}/.test(r.released) ? r.released : undefined
    const upcoming = !date || date > today
    for (const l of r.languages ?? []) {
      if (original && l.lang === original) continue
      const entry: VnTranslation = {
        lang: l.lang,
        status: l.mtl ? 'machine' : r.official && !r.patch ? 'official' : 'fan',
        partial: rtype === 'partial' || undefined,
        upcoming: upcoming || undefined,
        released: date,
        title: r.title,
        releaseId: r.id,
      }
      const have = best.get(l.lang)
      if (!have || rank(entry) > rank(have)) best.set(l.lang, entry)
    }
  }
  return [...best.values()].sort((a, b) => rank(b) - rank(a) || a.lang.localeCompare(b.lang))
}

export function originalLanguage(releases: VndbRelease[]): string | undefined {
  for (const r of releases) {
    if (!r.official || r.patch) continue
    const main = r.languages?.find((l) => l.main) ?? r.languages?.[0]
    if (main) return main.lang
  }
  return undefined
}
