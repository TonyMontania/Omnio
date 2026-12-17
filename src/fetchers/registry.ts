import type { ReactElement } from 'react'
import type { Item } from '../types'
import type { AchievementAccounts } from '../utils/achievementSync'
import type { Achievement, DeckCompat, License, ProtonRating, Screenshot, SpeedrunRecord, StoreLink, Track } from '../types/entities'

export interface FetcherSettings {
  sgdbApiKey?: string
  tmdbApiKey?: string
  igdbClientId?: string
  igdbClientSecret?: string
  priceCountry?: string
  comicvineApiKey?: string
  anidbClient?: string
  metronUser?: string
  metronPassword?: string
  hardcoverToken?: string
  googleBooksApiKey?: string
  bggToken?: string
  speedrunUser?: string
}

export type FetcherSettingsWithAccounts = FetcherSettings & AchievementAccounts

export interface FetcherApplyHints {
  parentGameTitle?: string
  vnRelations?: { vndbId: string; relation: string; title: string }[]
  suggestedTags?: string[]
}

export interface FetcherContext {
  initialQuery: string
  categoryId: string
  kind?: string
  settings: FetcherSettingsWithAccounts
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string, hints?: FetcherApplyHints) => void
  onClose: () => void
  game?: {
    onArtwork: (relativePath: string, kind: 'grids' | 'heroes' | 'logos') => void
    pcgwPage?: string
    onPcgwPage: (pageName: string | undefined) => void
    storeLinks: StoreLink[]
    onStoreLinks: (next: StoreLink[]) => void
    deckCompat?: DeckCompat
    onDeckCompat: (next: DeckCompat | undefined) => void
    protonRating?: ProtonRating
    onProtonRating: (next: ProtonRating | undefined) => void
    screenshots: Screenshot[]
    onScreenshots: (next: Screenshot[]) => void
    achievements: Achievement[]
    onAchievements: (next: Achievement[]) => void
    speedruns: SpeedrunRecord[]
    onSpeedruns: (next: SpeedrunRecord[]) => void
  }
  manga?: {
    item: Pick<Item, 'title' | 'categoryId' | 'alternativeTitles' | 'mangaupdatesId' | 'releaseYear'>
    licenses: License[]
    onLicenses: (next: License[]) => void
  }
  music?: {
    artist: string
    tracks: Track[]
    onLyrics: (trackId: string, lyrics: string) => void
    onCover: (relativePath: string) => void
  }
}

export type FetcherAuth =
  | 'none'
  | 'sgdbApiKey'
  | 'tmdbApiKey'
  | 'igdb'
  | 'comicvineApiKey'
  | 'anidbClient'
  | 'metron'
  | 'hardcover'
  | 'bgg'

export interface FetcherRegistration {
  id: string
  label: string
  categories: readonly string[]
  auth: FetcherAuth
  hint?: string | ((categoryId: string) => string)
  render: (ctx: FetcherContext) => ReactElement | null
}

export function resolveHint(reg: FetcherRegistration, categoryId: string): string {
  if (typeof reg.hint === 'function') return reg.hint(categoryId)
  return reg.hint ?? ''
}

export function authReady(auth: FetcherAuth, settings: FetcherSettings): boolean {
  switch (auth) {
    case 'none': return true
    case 'sgdbApiKey': return !!settings.sgdbApiKey
    case 'tmdbApiKey': return !!settings.tmdbApiKey
    case 'igdb': return !!(settings.igdbClientId && settings.igdbClientSecret)
    case 'comicvineApiKey': return !!settings.comicvineApiKey
    case 'anidbClient': return !!settings.anidbClient
    case 'metron': return !!(settings.metronUser && settings.metronPassword)
    case 'hardcover': return !!settings.hardcoverToken
    case 'bgg': return !!settings.bggToken
  }
}

const registry: FetcherRegistration[] = []

export function registerFetcher(reg: FetcherRegistration): void {
  const existing = registry.findIndex((r) => r.id === reg.id)
  if (existing >= 0) registry[existing] = reg
  else registry.push(reg)
}

export function getFetchersFor(categoryId: string): FetcherRegistration[] {
  return registry.filter((r) => r.categories.includes(categoryId))
}

export function _clearFetcherRegistryForTests(): void {
  registry.length = 0
}
