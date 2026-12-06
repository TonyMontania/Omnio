// Where a movie or show can be watched, per country, as TMDb reports it
// (the data comes from JustWatch). Cached for a day per title.

import { ttlCache } from './ttlCache'

export interface Provider { id: number; name: string; logo?: string }
export interface RegionProviders { link?: string; stream: Provider[]; free: Provider[]; rent: Provider[]; buy: Provider[] }
export interface WatchProviders { tmdbId: number; regions: Record<string, RegionProviders> }

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw => (v && typeof v === 'object' ? v as Raw : {})

function providers(list: unknown): Provider[] {
  if (!Array.isArray(list)) return []
  return list.map(obj)
    .sort((a, b) => Number(a.display_priority ?? 99) - Number(b.display_priority ?? 99))
    .flatMap((p) => typeof p.provider_id === 'number' && typeof p.provider_name === 'string'
      ? [{ id: p.provider_id, name: p.provider_name, logo: typeof p.logo_path === 'string' ? `https://image.tmdb.org/t/p/w92${p.logo_path}` : undefined }]
      : [])
}

/** TMDb's `watch/providers` answer (as the desktop app relays it), or null. */
export function parseWatchProviders(data: unknown): WatchProviders | null {
  const d = obj(data)
  if (typeof d.tmdbId !== 'number') return null
  const regions: Record<string, RegionProviders> = {}
  for (const [code, raw] of Object.entries(obj(d.results))) {
    const r = obj(raw)
    const free = [...providers(r.free), ...providers(r.ads)].filter((p, i, all) => all.findIndex((q) => q.id === p.id) === i)
    regions[code] = { link: typeof r.link === 'string' ? r.link : undefined, stream: providers(r.flatrate), free, rent: providers(r.rent), buy: providers(r.buy) }
  }
  return { tmdbId: d.tmdbId, regions }
}

// ── Country ──────────────────────────────────────────────────────────

const REGION_KEY = 'omnio-watch-region'

/** The country to show: the one picked before, else the system locale's, else the US. */
export function watchRegion(): string {
  const saved = localStorage.getItem(REGION_KEY)
  if (saved && /^[A-Z]{2}$/.test(saved)) return saved
  const fromLocale = (navigator.language.split('-')[1] ?? '').toUpperCase()
  return /^[A-Z]{2}$/.test(fromLocale) ? fromLocale : 'US'
}

export function setWatchRegion(code: string): void {
  localStorage.setItem(REGION_KEY, code)
}

export function regionName(code: string, lang: string): string {
  try { return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code } catch { return code }
}

/** Cached answers by title, so reopening a page doesn't ask again. */
export const providersCache = ttlCache<WatchProviders | null>('omnio-watch-providers-cache', 86_400_000)
