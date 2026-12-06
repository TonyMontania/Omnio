// Games read from a PC launcher's local library (GOG Galaxy 2, Playnite),
// turned into Games items. Shared by the launcher importers.

import type { AnyItem, Item } from '../types'
import type { GameStatus, StoreLink, StoreSlug } from '../types/entities'

export interface LauncherGame {
  key: string
  title: string
  /** Store release ids, as "store_id" (GOG Galaxy's release keys). */
  releaseKeys?: string[]
  /** Unix seconds or an ISO date. */
  releaseDate?: number | string | null
  genres?: string[]
  developers?: string[]
  publishers?: string[]
  /** 0–5. */
  rating?: number | null
  minutes?: number
  tags?: string[]
  /** Store names, when there are no release keys (Playnite's sources). */
  stores?: string[]
  platforms?: string[]
  status?: GameStatus
  favorite?: boolean
}

const STORES: Record<string, { slug: StoreSlug; label: string }> = {
  gog: { slug: 'gog', label: 'GOG' },
  steam: { slug: 'steam', label: 'Steam' },
  epic: { slug: 'epic', label: 'Epic' },
  itch: { slug: 'itch', label: 'itch.io' },
  humble: { slug: 'humble', label: 'Humble' },
  uplay: { slug: 'ubi', label: 'Ubisoft' },
  origin: { slug: 'ea', label: 'EA' },
  ea: { slug: 'ea', label: 'EA' },
  battlenet: { slug: 'battlenet', label: 'Battle.net' },
  rockstar: { slug: 'rockstar', label: 'Rockstar' },
  xboxone: { slug: 'xbox', label: 'Xbox' },
  xbox: { slug: 'xbox', label: 'Xbox' },
  psn: { slug: 'playstation', label: 'PlayStation' },
  amazon: { slug: 'other', label: 'Amazon' },
}

/** "steam_620" → Steam. */
export function storeOf(releaseKey: string): { slug: StoreSlug; label: string; id: string } {
  const i = releaseKey.indexOf('_')
  const prefix = i > 0 ? releaseKey.slice(0, i) : releaseKey
  const s = STORES[prefix.toLowerCase()] ?? { slug: 'other' as StoreSlug, label: prefix }
  return { ...s, id: i > 0 ? releaseKey.slice(i + 1) : '' }
}

export function storeLabels(game: LauncherGame): string[] {
  return [...new Set([...(game.releaseKeys ?? []).map((k) => storeOf(k).label), ...(game.stores ?? [])])]
}

function storeLinks(game: LauncherGame): StoreLink[] {
  const out: StoreLink[] = []
  for (const k of game.releaseKeys ?? []) {
    const s = storeOf(k)
    if (s.slug === 'steam' && /^\d+$/.test(s.id)) out.push({ id: crypto.randomUUID(), store: 'steam', url: `https://store.steampowered.com/app/${s.id}` })
  }
  return out
}

function yearOf(d: LauncherGame['releaseDate']): string | undefined {
  if (d == null || d === '') return undefined
  const date = typeof d === 'number' ? new Date(d * 1000) : new Date(d)
  const y = date.getUTCFullYear()
  if (Number.isFinite(y) && y > 1970) return String(y)
  return typeof d === 'string' ? /\b(19|20)\d{2}\b/.exec(d)?.[0] : undefined
}

const simplify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** The Games item already in the library with this title, if any. */
export function findExistingGame(items: AnyItem[], title: string): AnyItem | undefined {
  const want = simplify(title)
  return items.find((it) => it.categoryId === 'videojuegos' && simplify(it.title) === want)
}

export function hoursLabel(minutes?: number): string | undefined {
  if (!minutes || minutes <= 0) return undefined
  return String(Math.round((minutes / 60) * 10) / 10)
}

export function launcherGameToItem(game: LauncherGame, now = Date.now()): Item {
  const hours = hoursLabel(game.minutes)
  const links = storeLinks(game)
  const item: Item = {
    id: crypto.randomUUID(),
    categoryId: 'videojuegos',
    title: game.title,
    createdAt: now,
    ownership: 'owned',
    gameStatus: game.status ?? (hours ? 'played' : 'backlog'),
  }
  if (game.favorite) item.favorite = true
  if (game.platforms?.length) item.platforms = game.platforms
  const year = yearOf(game.releaseDate)
  if (year) item.releaseYear = year
  if (hours) item.playTime = hours
  if (game.rating && game.rating > 0) item.rating = Math.min(5, game.rating)
  if (game.genres?.length) item.genres = game.genres
  if (game.developers?.length) item.devs = game.developers
  if (game.publishers?.length) item.publishers = game.publishers
  if (game.tags?.length) item.tags = game.tags
  if (links.length) item.storeLinks = links
  return item
}
