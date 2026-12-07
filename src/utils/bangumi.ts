// Bangumi (bgm.tv) subjects mapped onto Omnio fields. Names come in
// Japanese or Chinese; the infobox is a list of free-form key/value rows.

import type { Item, AnimeFormat, AnimeSeason } from '../types'

export interface BangumiSubject {
  id: number
  name: string
  name_cn?: string
  summary?: string
  date?: string | null
  platform?: string
  images?: { large?: string; common?: string; medium?: string; small?: string; grid?: string } | null
  eps?: number
  total_episodes?: number
  volumes?: number
  rating?: { score?: number } | null
  meta_tags?: string[]
  infobox?: { key: string; value: string | { k?: string; v: string }[] }[]
}

const FORMATS: Record<string, AnimeFormat> = {
  TV: 'tv', WEB: 'ona', OVA: 'ova', OAD: 'ova', '剧场版': 'movie', Movie: 'movie', '电影': 'movie',
  'TV特别篇': 'special', '特别篇': 'special', SP: 'special', MV: 'music',
}

/** Every value an infobox row holds, as plain strings. */
export function infoValues(s: BangumiSubject, ...keys: string[]): string[] {
  const out: string[] = []
  for (const row of s.infobox ?? []) {
    if (!keys.includes(row.key)) continue
    const raw = typeof row.value === 'string' ? [row.value] : row.value.map((v) => v.v)
    for (const r of raw) {
      for (const part of r.split(/[、,，/／]/)) {
        // "米二（天津动漫堂）" → "米二": drop the parenthesised studio / role note.
        const clean = part.replace(/[（(][^）)]*[）)]/g, '').trim()
        if (clean && !out.includes(clean)) out.push(clean)
      }
    }
  }
  return out
}

export function cleanSummary(text?: string): string | undefined {
  const s = (text ?? '').replace(/\r\n?/g, '\n').replace(/^[\u3000 ]+/gm, '').trim()
  return s || undefined
}

function seasonOf(month: number): AnimeSeason | undefined {
  if (month >= 1 && month <= 3) return 'winter'
  if (month >= 4 && month <= 6) return 'spring'
  if (month >= 7 && month <= 9) return 'summer'
  if (month >= 10 && month <= 12) return 'fall'
  return undefined
}

/** Original name as the title; the Chinese name and aliases as alternatives. */
function titles(s: BangumiSubject): Pick<Item, 'title' | 'alternativeTitles'> {
  const title = s.name || s.name_cn || ''
  const alts = [s.name_cn ?? '', ...infoValues(s, '别名')].filter((a) => a && a !== title)
  const unique = [...new Set(alts)]
  return { title, alternativeTitles: unique.length ? unique : undefined }
}

export function bangumiToPatch(s: BangumiSubject, kind: 'anime' | 'manga'): Partial<Item> {
  const date = s.date || undefined
  const patch: Partial<Item> = { ...titles(s), releaseDate: date }
  if (kind === 'anime') {
    patch.animeDescription = cleanSummary(s.summary)
    patch.airedFrom = date
    if (date) {
      const [y, m] = date.split('-')
      patch.seasonYear = y
      patch.season = seasonOf(parseInt(m, 10))
    }
    patch.animeFormat = s.platform ? FORMATS[s.platform] : undefined
    const eps = s.total_episodes || s.eps
    patch.totalEpisodes = eps ? String(eps) : undefined
    const studios = infoValues(s, '动画制作', 'アニメーション制作')
    if (studios.length) patch.studios = studios
  } else {
    patch.mangaDescription = cleanSummary(s.summary)
    patch.totalVolumes = s.volumes ? String(s.volumes) : undefined
    patch.totalChapters = s.eps ? String(s.eps) : undefined
    const authors = infoValues(s, '作者', '原作')
    if (authors.length) patch.authors = authors
    const artists = infoValues(s, '作画')
    if (artists.length) patch.mangaArtists = artists
    const publisher = infoValues(s, '出版社')[0]
    if (publisher) patch.publisher = publisher
    const magazine = infoValues(s, '连载杂志')[0]
    if (magazine) patch.magazine = magazine
  }
  return patch
}
