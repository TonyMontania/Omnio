// Turns what data:load returns into the shape the app works with: moves
// images that older versions stored inline into asset files, upgrades
// legacy fields, and merges saved settings with the current defaults.
// Also the rename helpers used when the backend renames asset files.

import type { AnyItem, Item, MusicArtist, Collection } from '../types'
import type { GachaGame } from '../types/gacha'
import {
  DEFAULT_GAME_FIELDS, DEFAULT_MUSIC_FIELDS, DEFAULT_MANGA_FIELDS, DEFAULT_MOVIE_FIELDS,
  DEFAULT_ANIME_FIELDS, DEFAULT_SERIES_FIELDS, DEFAULT_BOOK_FIELDS, DEFAULT_VN_FIELDS, DEFAULT_COLLECTION_FIELDS,
} from '../types'
import { DEFAULT_SETTINGS, type Settings } from '../app/settings'
import { assetBasename } from '../utils/files'
import { CATEGORIES } from '../categories'

/** Saves an inline `data:` image as an asset file; returns its path, or null when it couldn't. */
export type SaveImage = (categoryId: string, kind: string, dataUrl: string, basename?: string) => Promise<string | null>

/** Moves inline images to files and upgrades legacy item fields. */
export async function migrateItems(list: AnyItem[], saveImage: SaveImage): Promise<{ list: AnyItem[]; changed: boolean }> {
  let changed = false
  const persist = async (val: string | undefined, categoryId: string, kind: string, basename?: string): Promise<string | undefined> => {
    if (!val || !val.startsWith('data:')) return val
    const rel = await saveImage(categoryId, kind, val, basename)
    if (typeof rel === 'string') { changed = true; return rel }
    return val
  }
  const migrated = await Promise.all(list.map(async (it) => {
    const cover = await persist(it.cover, it.categoryId, 'cover', assetBasename(it.title, 'cover'))
    const bannerImage = await persist(it.bannerImage, it.categoryId, 'banner', assetBasename(it.title, 'banner'))
    const bannerImage2 = await persist(it.bannerImage2, it.categoryId, 'banner', assetBasename(it.title, 'banner', 2))
    const logoImage = await persist(it.logoImage, it.categoryId, 'logo', assetBasename(it.title, 'logo'))
    let volumeCovers = it.volumeCovers
    if (volumeCovers && volumeCovers.length > 0) {
      volumeCovers = await Promise.all(volumeCovers.map(async (v) => ({ ...v, cover: (await persist(v.cover, it.categoryId, 'volume', assetBasename(it.title, 'volume', v.number))) ?? v.cover })))
    }
    const legacy = it as unknown as { devs?: unknown; publisher?: unknown }
    let devs = it.devs
    if (typeof legacy.devs === 'string') {
      devs = legacy.devs.split(',').map((s) => s.trim()).filter(Boolean)
      changed = true
    }
    let publishers = it.publishers
    // Only games carried the legacy single `publisher`; books use that
    // field for real and keep it.
    let stripLegacyPublisher = false
    if (!publishers && typeof legacy.publisher === 'string' && legacy.publisher && it.categoryId === 'videojuegos') {
      publishers = [legacy.publisher.trim()].filter(Boolean)
      changed = true
      stripLegacyPublisher = true
    }
    return { ...it, cover, bannerImage, bannerImage2, logoImage, volumeCovers, devs, publishers, ...(stripLegacyPublisher ? { publisher: undefined } : {}) }
  }))
  return { list: migrated, changed }
}

/** Moves inline artist photos and banners to files. */
export async function migrateArtists(list: MusicArtist[], saveImage: SaveImage): Promise<{ list: MusicArtist[]; changed: boolean }> {
  let changed = false
  const persist = async (val: string | undefined, kind: string, basename?: string): Promise<string | undefined> => {
    if (!val || !val.startsWith('data:')) return val
    const rel = await saveImage('artists', kind, val, basename)
    if (typeof rel === 'string') { changed = true; return rel }
    return val
  }
  const migrated = await Promise.all(list.map(async (a) => ({
    ...a,
    photo: await persist(a.photo, 'photo', assetBasename(a.name, 'photo')),
    bannerImage: await persist(a.bannerImage, 'photo', assetBasename(a.name, 'banner')),
  })))
  return { list: migrated, changed }
}

/**
 * Concerts used to live on music items; they belong to the artist. Moves
 * them over (creating the artist when needed), skips duplicates by date +
 * venue, and clears them from the items. Running it twice changes nothing.
 */
export function moveConcertsToArtists(items: AnyItem[], artists: MusicArtist[], now = Date.now()): { items: AnyItem[]; artists: MusicArtist[] } {
  const withConcerts = items.filter((i) => i.categoryId === 'musica' && Array.isArray(i.concerts) && i.concerts.length > 0)
  if (withConcerts.length === 0) return { items, artists }
  const byName = new Map<string, MusicArtist>()
  const nextArtists = artists.map((a) => ({ ...a }))
  for (const a of nextArtists) byName.set(a.name.trim().toLowerCase(), a)
  for (const it of withConcerts) {
    const key = (it.artist ?? '').trim().toLowerCase()
    if (!key) continue
    let artist = byName.get(key)
    if (!artist) {
      artist = { id: crypto.randomUUID(), name: (it.artist ?? '').trim(), createdAt: now }
      byName.set(key, artist)
      nextArtists.push(artist)
    }
    const seen = new Set((artist.concerts ?? []).map((c) => `${c.date}|${c.venue.toLowerCase()}`))
    const merged = [...(artist.concerts ?? [])]
    for (const c of it.concerts!) {
      const k = `${c.date}|${c.venue.toLowerCase()}`
      if (seen.has(k)) continue
      seen.add(k)
      merged.push(c)
    }
    artist.concerts = merged.length > 0 ? merged : undefined
  }
  return {
    items: items.map((i) => (i.categoryId === 'musica' && i.concerts ? { ...i, concerts: undefined } : i)),
    artists: nextArtists,
  }
}

/** HowLongToBeat was removed; drops the times older libraries still carry. */
export function stripHowLongToBeat(items: AnyItem[]): AnyItem[] {
  return items.map((i) => {
    if (!('hltbHours' in i || 'hltbHoursCompletionist' in i || 'hltbHoursExtras' in i)) return i
    const rest: Record<string, unknown> = { ...i }
    delete rest.hltbHours; delete rest.hltbHoursCompletionist; delete rest.hltbHoursExtras
    return rest as unknown as Item
  })
}

/**
 * Saved settings over the current defaults, field visibility merged per
 * library so new card fields appear switched on. Libraries that had Anime
 * enabled before Donghua existed get Donghua too.
 */
export function mergeSavedSettings(saved: Partial<Settings>): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    gameFields: { ...DEFAULT_GAME_FIELDS, ...saved.gameFields },
    musicFields: { ...DEFAULT_MUSIC_FIELDS, ...saved.musicFields },
    mangaFields: { ...DEFAULT_MANGA_FIELDS, ...saved.mangaFields },
    movieFields: { ...DEFAULT_MOVIE_FIELDS, ...saved.movieFields },
    animeFields: { ...DEFAULT_ANIME_FIELDS, ...saved.animeFields },
    seriesFields: { ...DEFAULT_SERIES_FIELDS, ...saved.seriesFields },
    bookFields: { ...DEFAULT_BOOK_FIELDS, ...saved.bookFields },
    vnFields: { ...DEFAULT_VN_FIELDS, ...(saved.vnFields ?? {}) },
    collectionFields: { ...DEFAULT_COLLECTION_FIELDS, ...(saved.collectionFields ?? {}) },
    ...mergeEnabledLibraries(saved),
  }
}

// Libraries that came out in 0.6.0, before the app remembered which
// libraries it had already offered. Saves without that record knew every
// other library.
const ADDED_IN_0_6 = ['light_novels', 'board_games', 'figures', 'tcg_cards']

/**
 * Turns on every library the user hasn't been offered yet, once. A saved
 * list of enabled libraries otherwise leaves new ones hidden; after this,
 * turning one off sticks.
 */
function mergeEnabledLibraries(saved: Partial<Settings>): Pick<Settings, 'enabledCategories' | 'knownCategories'> {
  const all: string[] = CATEGORIES.map((c) => c.id)
  if (!saved.enabledCategories) return { enabledCategories: undefined, knownCategories: all }
  const enabled = [...saved.enabledCategories]
  let known = saved.knownCategories
  if (!known) {
    known = all.filter((id) => !ADDED_IN_0_6.includes(id))
    // Donghua came out before ADDED_IN_0_6 too, and was turned on for anyone with Anime.
    if (enabled.includes('anime') && !enabled.includes('donghua')) enabled.push('donghua')
  }
  for (const id of all) {
    if (!known.includes(id) && !enabled.includes(id)) enabled.push(id)
  }
  return { enabledCategories: enabled, knownCategories: all }
}

/** Maps an old asset path to its new one; anything else passes through. */
export type AssetSwap = <T extends string | undefined>(path: T) => T

export function renameItemAssets(it: AnyItem, swap: AssetSwap): AnyItem {
  return {
    ...it,
    cover: swap(it.cover),
    bannerImage: swap(it.bannerImage),
    bannerImage2: swap(it.bannerImage2),
    logoImage: swap(it.logoImage),
    volumeCovers: it.volumeCovers?.map((v) => ({ ...v, cover: swap(v.cover) })),
    singleCovers: it.singleCovers?.map((s) => ({ ...s, cover: swap(s.cover) })),
    editions: it.editions?.map((e) => ({ ...e, cover: swap(e.cover) })),
    bundleContents: it.bundleContents?.map((b) => ({ ...b, cover: swap(b.cover) })),
    dlcList: it.dlcList?.map((d) => ({ ...d, cover: swap(d.cover) })),
    altCovers: it.altCovers?.map((c) => ({ ...c, path: swap(c.path) })),
    screenshots: it.screenshots?.map((s) => ({ ...s, path: swap(s.path) })),
    saveFiles: it.saveFiles?.map((f) => ({ ...f, path: swap(f.path) })),
    achievements: it.achievements?.map((a) => (a.icon ? { ...a, icon: swap(a.icon) } : a)),
  }
}

export function renameArtistAssets(a: MusicArtist, swap: AssetSwap): MusicArtist {
  return { ...a, photo: swap(a.photo), bannerImage: swap(a.bannerImage) }
}

export function renameCollectionAssets(g: Collection, swap: AssetSwap): Collection {
  return { ...g, cover: swap(g.cover) }
}

/**
 * Every image a gacha game holds: its icon and cover, pull screenshots,
 * event art, and each unit's portrait, art and skill, duplicate and
 * material icons. A page left pointing at a moved file shows it broken.
 */
export function renameGachaAssets(g: GachaGame, swap: AssetSwap): GachaGame {
  const icons = <T extends { icon?: string }>(list?: T[]) => list?.map((e) => ({ ...e, icon: swap(e.icon) }))
  return {
    ...g,
    cover: swap(g.cover),
    poster: swap(g.poster),
    pulls: g.pulls.map((p) => (p.image ? { ...p, image: swap(p.image) } : p)),
    events: g.events?.map((e) => (e.image ? { ...e, image: swap(e.image) } : e)),
    units: g.units?.map((u) => ({
      ...u,
      portrait: swap(u.portrait),
      info: u.info && { ...u.info, portrait: swap(u.info.portrait), skills: icons(u.info.skills)!, dupes: icons(u.info.dupes)!, materials: icons(u.info.materials), modules: u.info.modules?.map((m) => ({ ...m, icon: swap(m.icon), art: swap(m.art) })) },
    })),
  }
}

/** Builds the swap function from the renames the backend reports. */
export function assetSwap(rewrites: { from: string; to: string }[]): AssetSwap {
  const map = new Map(rewrites.map((r) => [r.from, r.to]))
  return (<T extends string | undefined>(v: T): T => (v && map.has(v) ? map.get(v)! as T : v)) as AssetSwap
}
