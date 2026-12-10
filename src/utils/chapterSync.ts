// New chapters of the manga, manhwa and manhua you're reading, from
// MangaUpdates. Each title is linked to its series by name once (0 = no
// match, retried a week later), then its latest chapter is refreshed
// twice a day.

import type { AnyItem } from '../types'
import { LOOKUP_RETRY_MS, type ItemPatch } from './airingSync'

const HOUR = 60 * 60 * 1000
export const CHAPTER_REFRESH_MS = 12 * HOUR
const REQUEST_GAP_MS = 1000

type Envelope<T> = { ok: true; data: T } | { ok: false; error: string }

export interface MuHit { id: number; title?: string; hit?: string; type?: string; year?: string }
export interface MuSeries {
  id: number; latestChapter?: number | null; completed?: boolean | null; url?: string | null
  publishers?: { publisher_name?: string; type?: string; notes?: string }[] | null
}

export interface ChapterApi {
  search: (title: string) => Promise<Envelope<MuHit[]>>
  series: (id: number) => Promise<Envelope<MuSeries>>
  sleep: (ms: number) => Promise<void>
}

export interface ChapterNotice { id: string; title: string; chapter: number }

const TYPE_OF: Record<string, string> = { manga: 'manga', manhwa: 'manhwa', manhua: 'manhua', light_novels: 'novel' }
// Fan works, prose and art books share names with the series they're about.
const OTHER_WORKS = new Set(['doujinshi', 'novel', 'artbook'])

export function tracksChapters(item: AnyItem): boolean {
  return !!TYPE_OF[item.categoryId] && item.mangaStatus === 'reading'
}

const norm = (s?: string) => (s ?? '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

export function pickSeries(hits: MuHit[], item: AnyItem): MuHit | undefined {
  const titles = new Set([item.title, ...(item.alternativeTitles ?? [])].map(norm).filter(Boolean))
  const own = TYPE_OF[item.categoryId]
  const matches = hits.filter((h) => {
    const type = (h.type ?? '').toLowerCase()
    return (type === own || !OTHER_WORKS.has(type)) && (titles.has(norm(h.title)) || titles.has(norm(h.hit)))
  })
  const sameType = matches.filter((h) => (h.type ?? '').toLowerCase() === own)
  const pool = sameType.length > 0 ? sameType : matches
  const year = (item.releaseYear ?? item.startYear)?.slice(0, 4)
  return (year ? pool.find((h) => h.year === year) : undefined) ?? pool[0]
}

/** Chapters out past the one you're on; 0 when unknown or caught up. */
export function unreadChapters(item: AnyItem): number {
  const latest = item.latestChapter?.chapter
  const read = parseFloat(item.chaptersRead ?? '')
  if (!latest || !Number.isFinite(read)) return 0
  return Math.max(0, Math.floor(latest - read))
}

export async function syncChapters(items: AnyItem[], api: ChapterApi, opts: { now?: number; maxRequests?: number } = {}): Promise<{ patches: ItemPatch[]; notices: ChapterNotice[] }> {
  const now = opts.now ?? Date.now()
  let budget = opts.maxRequests ?? 12
  const patches: ItemPatch[] = []
  const notices: ChapterNotice[] = []
  let first = true
  const pace = async () => { if (!first) await api.sleep(REQUEST_GAP_MS); first = false }

  for (const item of items.filter(tracksChapters)) {
    if (budget <= 0) break
    let id = item.mangaupdatesId
    const patch: Partial<AnyItem> = {}
    if (!id) {
      if (id === 0 && item.mangaupdatesCheckedAt && now - item.mangaupdatesCheckedAt < LOOKUP_RETRY_MS) continue
      budget--
      await pace()
      const r = await api.search(item.title)
      if (!r.ok) break
      id = pickSeries(r.data, item)?.id
      patch.mangaupdatesId = id ?? 0
      patch.mangaupdatesCheckedAt = now
    }
    const stale = !item.latestChapter || now - item.latestChapter.checkedAt > CHAPTER_REFRESH_MS
    if (id && (stale || !item.mangaupdatesId) && budget > 0) {
      budget--
      await pace()
      const r = await api.series(id)
      if (!r.ok) break
      const chapter = r.data.latestChapter ?? undefined
      if (chapter) {
        patch.latestChapter = { chapter, checkedAt: now, ...(r.data.url ? { url: r.data.url } : {}) }
        // Only a chapter that came out since the last check is news; the
        // first look just learns where the series is.
        const before = item.latestChapter?.chapter
        if (before && chapter > before && unreadChapters({ ...item, latestChapter: patch.latestChapter }) > 0) {
          notices.push({ id: item.id, title: item.title, chapter })
        }
      }
    }
    if (Object.keys(patch).length > 0) patches.push({ id: item.id, patch })
  }
  return { patches, notices }
}
