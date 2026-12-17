// When fetched metadata would replace something already on the form, the
// editor asks field by field which value to keep. This module finds those
// fields and builds the patch from the user's choices; the dialog lives in
// components/MetadataMergeModal.tsx.

import { isAnimeLikeCategory, isMangaLikeCategory } from '../categories'
import { t } from '../i18n'
import type { AnyItem } from '../types'
import type { CategoryId } from '../types/items'

export interface PatchConflict {
  /** Key in the fetched patch. */
  key: keyof AnyItem
  label: string
  current: unknown
  incoming: unknown
  /** new: the field is empty now · replace: it holds something else ·
   *  same: it already holds this value. */
  kind?: 'new' | 'replace' | 'same'
}

/** The form field a fetched generic `description` lands in. */
export function descriptionTarget(cat: CategoryId): keyof AnyItem {
  if (isAnimeLikeCategory(cat)) return 'animeDescription'
  if (isMangaLikeCategory(cat)) return 'mangaDescription'
  if (cat === 'peliculas') return 'movieDescription'
  if (cat === 'series') return 'seriesDescription'
  return 'description'
}

const LABELS: Partial<Record<keyof AnyItem, string>> = {
  title: 'Title', alternativeTitles: 'Alternative titles', genres: 'Genres',
  releaseDate: 'Release date', releaseYear: 'Release year', duration: 'Duration',
  airedFrom: 'Aired from', airedTo: 'Aired to', seasonYear: 'Season year', season: 'Season',
  episodeDuration: 'Episode duration', unitCount: 'Units', studios: 'Studios',
  animeFormat: 'Format', animeSource: 'Source', totalEpisodes: 'Total episodes',
  airingStatus: 'Airing status', demographic: 'Demographic',
  description: 'Description', animeDescription: 'Description', mangaDescription: 'Description',
  movieDescription: 'Description', seriesDescription: 'Description', vnDescription: 'Description',
  cast: 'Cast', directors: 'Directors', writers: 'Writers', showrunners: 'Showrunners',
  productionCompanies: 'Production companies', distributors: 'Distributors', network: 'Network',
  country: 'Country', language: 'Language', contentRating: 'Content rating', seriesFormat: 'Format',
  startYear: 'Start year', endYear: 'End year', seasons: 'Seasons', episodes: 'Episodes',
  artist: 'Artist', musicType: 'Type', label: 'Label', producers: 'Producers', tracks: 'Tracks', discCount: 'Discs',
  devs: 'Developers', publishers: 'Publishers', platforms: 'Platforms', franchise: 'Franchise',
  ageRating: 'Age rating', authors: 'Authors', mangaArtists: 'Artists', totalChapters: 'Total chapters',
  totalVolumes: 'Total volumes', magazine: 'Magazine', pubStatus: 'Publication status',
  publisher: 'Publisher', isbn: 'ISBN', totalPages: 'Pages', saga: 'Saga', sagaIndex: 'Saga number',
  bookFormat: 'Format', translator: 'Translator', vnAliases: 'Aliases', vnLength: 'Length',
  vnLengthHours: 'Length (hours)', vnEngine: 'Engine', vnOriginalLanguage: 'Original language',
  vnLanguages: 'Languages', vnStaff: 'Staff', vnCharacters: 'Characters', vnEditions: 'Editions',
  vnPublishers: 'Publishers', vnScreenshots: 'Screenshots', vnCovers: 'Covers',
  vnCommunityRating: 'Community rating', vnDevStatus: 'Development status', tags: 'Tags',
  bgDesigners: 'Designers', bgMechanics: 'Mechanics', bgPlayersMin: 'Fewest players', bgPlayersMax: 'Most players',
  bgPlayTime: 'Play time (min)', bgMinAge: 'Minimum age', bgWeight: 'Weight',
  cardSet: 'Set', cardSetCode: 'Set code', cardNumber: 'Number', cardRarity: 'Rarity', cardType: 'Type',
  cardArtist: 'Illustrator', cardPrice: 'Market price', cardLanguage: 'Language',
}

// Same field, named the way a library calls it.
const LIBRARY_LABELS: Partial<Record<CategoryId, Partial<Record<keyof AnyItem, string>>>> = {
  board_games: { genres: 'Categories', releaseYear: 'Year published' },
}

// Where the item came from, not what it is about: these follow the fetch
// without asking.
const NEVER_ASK = new Set<string>(['gameSource', 'musicSource', 'mangaSource', 'bookSource', 'vndbId', 'mangadexId', 'metronId', 'visualNovelStatus', 'bggId', 'cardApiId', 'cardGame', 'cardPriceCurrency', 'cardPriceAt'])

export function isEmptyValue(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true
  if (Array.isArray(v)) return v.length === 0
  return false
}

export function same(a: unknown, b: unknown): boolean {
  if (typeof a === 'string' && typeof b === 'string') return a.trim() === b.trim()
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Every field the fetched data brings, compared with the form: new (the
 * field is empty), replace (it holds something else) or same. Yes/no
 * switches and source markers aren't listed; they follow the fetch.
 */
export function describePatch(patch: Partial<AnyItem>, current: AnyItem, cat: CategoryId): PatchConflict[] {
  const out: PatchConflict[] = []
  for (const [k, incoming] of Object.entries(patch)) {
    const key = k as keyof AnyItem
    if (NEVER_ASK.has(k) || isEmptyValue(incoming) || typeof incoming === 'boolean') continue
    const target = key === 'description' ? descriptionTarget(cat) : key
    if (key === 'tags' && cat !== 'visual_novels') continue
    // A specific description key in the same patch wins over the generic one.
    if (key === 'description' && target !== 'description' && patch[target] !== undefined) continue
    const now = (current as unknown as Record<string, unknown>)[target]
    const kind = isEmptyValue(now) ? 'new' : same(now, incoming) ? 'same' : 'replace'
    out.push({ key, label: t(LIBRARY_LABELS[cat]?.[target] ?? LABELS[target] ?? LABELS[key] ?? String(key)), current: now, incoming, kind })
  }
  return out
}

/** Only the fields that would replace something already filled in. */
export function findPatchConflicts(patch: Partial<AnyItem>, current: AnyItem, cat: CategoryId): PatchConflict[] {
  return describePatch(patch, current, cat).filter((c) => c.kind === 'replace')
}

/** new / replace / same for one value (images and other one-off fields). */
export function fieldKind(current: unknown, incoming: unknown): NonNullable<PatchConflict['kind']> {
  return isEmptyValue(current) ? 'new' : same(current, incoming) ? 'same' : 'replace'
}

/** The patch without the fields the user chose to keep. */
export function withoutKept(patch: Partial<AnyItem>, kept: Set<string>): Partial<AnyItem> {
  const next: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(patch)) if (!kept.has(k)) next[k] = v
  return next as Partial<AnyItem>
}

const NAME_KEYS = ['name', 'title', 'role']

/** Short readable form of a field value for the comparison. */
export function previewValue(v: unknown): { text: string; count?: number } {
  if (typeof v === 'string') return { text: v.length > 280 ? `${v.slice(0, 280)}…` : v }
  if (typeof v === 'number') return { text: String(v) }
  if (Array.isArray(v)) {
    const names = v.map((e) => {
      if (typeof e === 'string' || typeof e === 'number') return String(e)
      if (e && typeof e === 'object') {
        const r = e as Record<string, unknown>
        const k = NAME_KEYS.find((n) => typeof r[n] === 'string' && r[n])
        return k ? String(r[k]) : ''
      }
      return ''
    }).filter(Boolean)
    const shown = names.slice(0, 8).join(', ')
    return { text: names.length > 8 ? `${shown}…` : shown, count: v.length }
  }
  return { text: v === undefined || v === null ? '' : JSON.stringify(v).slice(0, 200) }
}
