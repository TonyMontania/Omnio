// Bringing board games in: a BoardGameGeek collection (with its plays) or
// a BG Stats export. Both end up as the same rows, matched against the
// library by BoardGameGeek id, then by title.

import type { AnyItem, Item } from '../types'
import type { BoardGamePlay, OwnStatus } from '../types/collectibles'

export interface ImportedGame {
  key: string
  title: string
  year?: string
  bggId?: string
  image?: string
  status: OwnStatus
  /** 0–5, the library's scale. */
  rating?: number
  note?: string
  plays: BoardGamePlay[]
  playersMin?: string
  playersMax?: string
  playTime?: string
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/** The board game in the library this row is, if any. */
export function matchGame(existing: Item[], g: Pick<ImportedGame, 'title' | 'bggId'>): Item | undefined {
  const games = existing.filter((i) => i.categoryId === 'board_games')
  if (g.bggId) {
    const byId = games.find((i) => i.bggId === g.bggId)
    if (byId) return byId
  }
  const title = norm(g.title)
  return games.find((i) => norm(i.title) === title)
}

/** Plays not logged yet: same day, same players and same length count as the same play. */
export function mergePlays(current: BoardGamePlay[] | undefined, incoming: BoardGamePlay[]): BoardGamePlay[] {
  const list = [...(current ?? [])]
  const sig = (p: BoardGamePlay) => [p.date, (p.players ?? []).map((x) => x.toLowerCase()).sort().join('|'), p.minutes ?? ''].join('#')
  const seenIds = new Set(list.map((p) => p.id))
  const seen = new Map<string, number>()
  for (const p of list) seen.set(sig(p), (seen.get(sig(p)) ?? 0) + 1)
  for (const p of incoming) {
    if (seenIds.has(p.id)) continue
    const s = sig(p)
    const left = seen.get(s) ?? 0
    if (left > 0) { seen.set(s, left - 1); continue }
    list.push(p)
  }
  return list.sort((a, b) => a.date.localeCompare(b.date))
}

/** What an imported row changes on a game already in the library. */
export function importPatch(item: Item | undefined, g: ImportedGame): Partial<AnyItem> {
  const patch: Partial<AnyItem> = {}
  if (!item?.bggId && g.bggId) patch.bggId = g.bggId
  if (!item?.releaseYear && g.year) patch.releaseYear = g.year
  if (!item?.rating && g.rating) patch.rating = g.rating
  if (!item?.cover && g.image) patch.cover = g.image
  if (!item?.bgPlayersMin && g.playersMin) patch.bgPlayersMin = g.playersMin
  if (!item?.bgPlayersMax && g.playersMax) patch.bgPlayersMax = g.playersMax
  if (!item?.bgPlayTime && g.playTime) patch.bgPlayTime = g.playTime
  if (!item) {
    patch.ownStatus = g.status
    if (g.note) patch.notes = g.note
  }
  if (g.plays.length > 0) {
    const merged = mergePlays(item?.bgPlays, g.plays)
    if (merged.length !== (item?.bgPlays?.length ?? 0)) patch.bgPlays = merged
  }
  return patch
}

// -- BG Stats -----------------------------------------------------------

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const pos = (v: unknown) => (Number(v) > 0 ? String(Math.round(Number(v))) : undefined)

/** Reads a BG Stats export (Settings → Export in the app, a JSON file). */
export function parseBgStats(text: string): ImportedGame[] {
  const data = obj(JSON.parse(text))
  const games = arr(data.games).map(obj)
  if (games.length === 0 && arr(data.plays).length === 0) throw new Error('not a BG Stats export')
  const players = new Map(arr(data.players).map(obj).map((p) => [str(p.id), str(p.name)]))
  const out = new Map<string, ImportedGame>()
  for (const g of games) {
    const id = str(g.id)
    const title = str(g.name)
    if (!id || !title) continue
    out.set(id, {
      key: `bgstats:${id}`,
      title,
      year: pos(g.bggYear),
      bggId: pos(g.bggId),
      image: str(g.urlImage) || undefined,
      status: g.isWishlist ? 'wishlist' : 'owned',
      rating: Number(g.rating) > 0 ? Math.min(5, Math.round(Number(g.rating) * 50) / 100) : undefined,
      plays: [],
      playersMin: pos(g.minPlayerCount),
      playersMax: pos(g.maxPlayerCount),
      playTime: pos(g.maxPlayTime) ?? pos(g.minPlayTime),
    })
  }
  for (const p of arr(data.plays).map(obj)) {
    const game = out.get(str(p.gameRefId))
    const date = str(p.playDate).slice(0, 10)
    if (!game || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    const scores = arr(p.playerScores).map(obj)
    const names = scores.map((s) => players.get(str(s.playerRefId)) ?? '').filter(Boolean)
    const winner = scores.find((s) => s.winner === true)
    const minutes = Number(p.durationMin)
    game.plays.push({
      id: `bgstats-${str(p.uuid) || crypto.randomUUID()}`,
      date,
      players: names.length > 0 ? names : undefined,
      winner: winner ? players.get(str(winner.playerRefId)) || undefined : undefined,
      minutes: minutes > 0 ? Math.round(minutes) : undefined,
      note: str(p.comments) || undefined,
    })
  }
  return [...out.values()]
}
