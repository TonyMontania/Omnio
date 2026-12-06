// Openings and endings from AnimeThemes, read out of their API's `anime`
// list into what the detail page shows. Videos stream from their CDN;
// only the list is cached here, for a few days.

export interface ThemeVideo { url: string; resolution?: number }
export interface ThemeEntry { version?: number; episodes?: string; nsfw: boolean; spoiler: boolean; video?: ThemeVideo }
export interface AnimeTheme {
  id: string
  kind: 'OP' | 'ED'
  sequence?: number
  slug: string
  song?: string
  artists: string[]
  entries: ThemeEntry[]
}
export interface AnimeThemesResult { name: string; slug: string; themes: AnimeTheme[] }

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw => (v && typeof v === 'object' ? v as Raw : {})
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : [])
const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

/** The best video of an entry: the highest resolution that isn't a lyrics or overlap cut, when there's a choice. */
function bestVideo(videos: Raw[]): ThemeVideo | undefined {
  const usable = videos.filter((v) => str(v.link) || str(v.basename))
  const clean = usable.filter((v) => !v.lyrics && (v.overlap === undefined || v.overlap === 'None'))
  const pick = (clean.length > 0 ? clean : usable).sort((a, b) => (num(b.resolution) ?? 0) - (num(a.resolution) ?? 0))[0]
  if (!pick) return undefined
  const url = str(pick.link) ?? `https://v.animethemes.moe/${str(pick.basename)}`
  return { url, resolution: num(pick.resolution) }
}

/** The first anime in an AnimeThemes response, or null when there's none. */
export function parseAnimeThemes(data: unknown): AnimeThemesResult | null {
  const anime = arr(obj(data).anime)[0]
  if (!anime) return null
  const themes: AnimeTheme[] = []
  for (const th of arr(anime.animethemes)) {
    const type = str(th.type)
    if (type !== 'OP' && type !== 'ED') continue
    const song = obj(th.song)
    const entries = arr(th.animethemeentries).map((e) => ({
      version: num(e.version),
      episodes: str(e.episodes),
      nsfw: e.nsfw === true,
      spoiler: e.spoiler === true,
      video: bestVideo(arr(e.videos)),
    }))
    themes.push({
      id: String(th.id ?? `${type}${th.sequence ?? ''}`),
      kind: type,
      sequence: num(th.sequence),
      slug: str(th.slug) ?? `${type}${th.sequence ?? ''}`,
      song: str(song.title),
      artists: arr(song.artists).map((a) => str(obj(a.artistsong).as) ?? str(a.name)).filter((n): n is string => !!n),
      entries,
    })
  }
  themes.sort((a, b) => (a.kind === b.kind ? (a.sequence ?? 0) - (b.sequence ?? 0) : a.kind === 'OP' ? -1 : 1))
  return { name: str(anime.name) ?? '', slug: str(anime.slug) ?? '', themes }
}

// ── Cache ────────────────────────────────────────────────────────────

const CACHE_KEY = 'omnio-animethemes-cache'
const CACHE_MS = 3 * 86_400_000
const CACHE_MAX = 40
type Cache = Record<string, { at: number; result: AnimeThemesResult | null }>

function readAll(): Cache {
  try { return obj(JSON.parse(localStorage.getItem(CACHE_KEY) ?? '{}')) as Cache } catch { return {} }
}

export function cachedThemes(key: string, now = Date.now()): { result: AnimeThemesResult | null } | undefined {
  const hit = readAll()[key]
  return hit && now - hit.at < CACHE_MS ? { result: hit.result } : undefined
}

export function storeThemes(key: string, result: AnimeThemesResult | null, now = Date.now()): void {
  const all = readAll()
  all[key] = { at: now, result }
  const keep = Object.entries(all).filter(([, v]) => now - v.at < CACHE_MS).sort((a, b) => b[1].at - a[1].at).slice(0, CACHE_MAX)
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(Object.fromEntries(keep))) } catch { /* full storage: skip caching */ }
}
