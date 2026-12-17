export interface QuickAddMatch {
  fetcherId: string
  query: string
  source: string
}

interface Pattern {
  fetcherId: string
  source: string
  regex: RegExp
  slugGroup: number
}

const PATTERNS: Pattern[] = [
  { fetcherId: 'igdb', source: 'IGDB', regex: /igdb\.com\/games\/([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'tmdb', source: 'TMDb', regex: /themoviedb\.org\/movie\/\d+-([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'tmdb', source: 'TMDb', regex: /themoviedb\.org\/movie\/(\d+)(?:\/|\?|#|$)/i, slugGroup: 1 },
  { fetcherId: 'tmdb', source: 'TMDb', regex: /themoviedb\.org\/tv\/\d+-([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'tmdb', source: 'TMDb', regex: /themoviedb\.org\/tv\/(\d+)(?:\/|\?|#|$)/i, slugGroup: 1 },
  { fetcherId: 'anilist', source: 'AniList', regex: /anilist\.co\/(?:anime|manga)\/\d+\/([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'anilist', source: 'MyAnimeList', regex: /myanimelist\.net\/(?:anime|manga)\/\d+\/([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'vndb', source: 'VNDB', regex: /vndb\.org\/(v\d+)/i, slugGroup: 1 },
  { fetcherId: 'mangadex', source: 'MangaDex', regex: /mangadex\.org\/title\/[a-f0-9-]{36}\/([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'openlibrary', source: 'OpenLibrary', regex: /openlibrary\.org\/works\/OL\d+W\/([^/?#]+)/i, slugGroup: 1 },
  { fetcherId: 'igdb', source: 'Steam', regex: /store\.steampowered\.com\/app\/\d+\/([^/?#]+)/i, slugGroup: 1 },
]

function humanize(slug: string): string {
  return decodeURIComponent(slug)
    .replace(/[-_+]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function detectQuickAddUrl(text: string, availableFetcherIds: readonly string[]): QuickAddMatch | null {
  const trimmed = text.trim()
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null
  const available = new Set(availableFetcherIds)
  for (const p of PATTERNS) {
    const m = trimmed.match(p.regex)
    if (!m) continue
    if (!available.has(p.fetcherId)) continue
    const raw = m[p.slugGroup] ?? ''
    const query = humanize(raw)
    if (!query) continue
    return { fetcherId: p.fetcherId, query, source: p.source }
  }
  return null
}
