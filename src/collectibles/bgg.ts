// BoardGameGeek: search, game details, and a user's collection and plays,
// read from the XML API through the backend (`bgg:get`). The token is the
// user's own, from Settings → Integrations.

import type { AnyItem } from '../types'
import type { BoardGamePlay, OwnStatus } from '../types/collectibles'
import { t } from '../i18n'

export interface BggHit {
  id: string
  name: string
  year?: string
}

export interface BggThing {
  id: string
  name: string
  altNames: string[]
  image?: string
  description?: string
  year?: string
  minPlayers?: string
  maxPlayers?: string
  playTime?: string
  minAge?: string
  weight?: string
  categories: string[]
  mechanics: string[]
  designers: string[]
  publishers: string[]
}

export interface BggOwned {
  id: string
  name: string
  year?: string
  image?: string
  status: OwnStatus
  plays: number
  /** Their own rating on BoardGameGeek, 1–10. */
  rating?: number
  comment?: string
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** One XML API call; retries while BoardGameGeek prepares a collection (202). */
export async function bggXml(token: string, path: 'search' | 'thing' | 'collection' | 'plays', params: [string, string][]): Promise<Document> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await window.ipcRenderer.invoke('bgg:get', path, params, token) as { status: number; body: string }
    if (res.status === 202) { await wait(2000 + attempt * 1500); continue }
    if (res.status === 401 || res.status === 403) throw new Error(t('BoardGameGeek did not accept the token. Check it in Settings → Integrations.'))
    if (res.status === 429) throw new Error(t('BoardGameGeek is asking to slow down. Try again in a minute.'))
    if (res.status >= 400) throw new Error(t('BoardGameGeek answered with error {status}.', { status: res.status }))
    const doc = new DOMParser().parseFromString(res.body, 'text/xml')
    const err = doc.querySelector('errors error message, error message')
    if (err?.textContent) throw new Error(err.textContent.trim())
    return doc
  }
  throw new Error(t('BoardGameGeek is still preparing this collection. Try again in a minute.'))
}

const attr = (el: Element | null | undefined, sel: string, name = 'value') => {
  const v = el?.querySelector(sel)?.getAttribute(name)?.trim()
  return v ? v : undefined
}
const positive = (v: string | undefined) => (v && Number(v) > 0 ? String(Number(v)) : undefined)
const links = (item: Element, type: string, limit = 12) =>
  Array.from(item.querySelectorAll(`link[type="${type}"]`)).map((l) => l.getAttribute('value') ?? '').filter((v) => v && v !== '(Uncredited)').slice(0, limit)

/** BGG descriptions are HTML-escaped once more than needed; this undoes it. */
export function cleanDescription(text: string | undefined): string | undefined {
  if (!text) return undefined
  const ta = typeof document !== 'undefined' ? document.createElement('textarea') : null
  let out = text
  if (ta) { ta.innerHTML = text; out = ta.value }
  out = out.replace(/&#10;/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
  return out || undefined
}

export function parseSearch(doc: Document): BggHit[] {
  return Array.from(doc.querySelectorAll('items > item')).map((it) => ({
    id: it.getAttribute('id') ?? '',
    name: attr(it, 'name') ?? '',
    year: attr(it, 'yearpublished'),
  })).filter((h) => h.id && h.name)
}

export function parseThings(doc: Document): BggThing[] {
  return Array.from(doc.querySelectorAll('items > item')).map((it) => {
    const primary = it.querySelector('name[type="primary"]')?.getAttribute('value') ?? ''
    const weight = attr(it, 'statistics ratings averageweight')
    return {
      id: it.getAttribute('id') ?? '',
      name: primary,
      altNames: Array.from(it.querySelectorAll('name[type="alternate"]')).map((n) => n.getAttribute('value') ?? '').filter(Boolean).slice(0, 6),
      image: it.querySelector('image')?.textContent?.trim() || undefined,
      description: cleanDescription(it.querySelector('description')?.textContent ?? undefined),
      year: positive(attr(it, 'yearpublished')),
      minPlayers: positive(attr(it, 'minplayers')),
      maxPlayers: positive(attr(it, 'maxplayers')),
      playTime: positive(attr(it, 'playingtime')),
      minAge: positive(attr(it, 'minage')),
      weight: weight && Number(weight) > 0 ? (Math.round(Number(weight) * 10) / 10).toString() : undefined,
      categories: links(it, 'boardgamecategory'),
      mechanics: links(it, 'boardgamemechanic'),
      designers: links(it, 'boardgamedesigner'),
      publishers: links(it, 'boardgamepublisher', 4),
    }
  }).filter((x) => x.id && x.name)
}

/** What a BoardGameGeek game fills in the editor. */
export function thingPatch(g: BggThing): Partial<AnyItem> {
  return {
    title: g.name,
    alternativeTitles: g.altNames.length > 0 ? g.altNames : undefined,
    description: g.description,
    releaseYear: g.year,
    genres: g.categories.length > 0 ? g.categories : undefined,
    publishers: g.publishers.length > 0 ? g.publishers : undefined,
    bgDesigners: g.designers.length > 0 ? g.designers : undefined,
    bgMechanics: g.mechanics.length > 0 ? g.mechanics : undefined,
    bgPlayersMin: g.minPlayers,
    bgPlayersMax: g.maxPlayers,
    bgPlayTime: g.playTime,
    bgMinAge: g.minAge,
    bgWeight: g.weight,
    bggId: g.id,
  }
}

export async function searchGames(token: string, query: string): Promise<BggHit[]> {
  const doc = await bggXml(token, 'search', [['query', query], ['type', 'boardgame,boardgameexpansion']])
  return parseSearch(doc).slice(0, 30)
}

/** Details of up to 20 games per call (the API's limit). */
export async function getGames(token: string, ids: string[]): Promise<BggThing[]> {
  const out: BggThing[] = []
  for (let i = 0; i < ids.length; i += 20) {
    const doc = await bggXml(token, 'thing', [['id', ids.slice(i, i + 20).join(',')], ['stats', '1']])
    out.push(...parseThings(doc))
  }
  return out
}

function ownStatusOf(status: Element | null): OwnStatus | null {
  const on = (name: string) => status?.getAttribute(name) === '1'
  if (on('own')) return 'owned'
  if (on('preordered')) return 'preordered'
  if (on('prevowned')) return 'sold'
  if (on('wishlist') || on('want') || on('wanttobuy')) return 'wishlist'
  return null
}

/** Games in a collection: owned, preordered, previously owned or wished for. Played-only entries are left out. */
export function parseCollection(doc: Document): BggOwned[] {
  const out: BggOwned[] = []
  for (const it of Array.from(doc.querySelectorAll('items > item'))) {
    const status = ownStatusOf(it.querySelector('status'))
    if (!status) continue
    const rating = Number(attr(it, 'stats rating'))
    out.push({
      id: it.getAttribute('objectid') ?? '',
      name: it.querySelector('name')?.textContent?.trim() ?? '',
      year: it.querySelector('yearpublished')?.textContent?.trim() || undefined,
      image: it.querySelector('image')?.textContent?.trim() || undefined,
      status,
      plays: Number(it.querySelector('numplays')?.textContent ?? 0) || 0,
      rating: Number.isFinite(rating) && rating > 0 ? rating : undefined,
      comment: it.querySelector('comment')?.textContent?.trim() || undefined,
    })
  }
  return out.filter((x) => x.id && x.name)
}

export async function getCollection(token: string, username: string): Promise<BggOwned[]> {
  const doc = await bggXml(token, 'collection', [['username', username], ['stats', '1']])
  return parseCollection(doc)
}

/** Logged plays, keyed by BoardGameGeek game id. */
export function parsePlays(doc: Document): Map<string, BoardGamePlay[]> {
  const out = new Map<string, BoardGamePlay[]>()
  for (const p of Array.from(doc.querySelectorAll('plays > play'))) {
    const gameId = p.querySelector('item')?.getAttribute('objectid')
    const date = p.getAttribute('date')
    if (!gameId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    const players = Array.from(p.querySelectorAll('players player'))
    const names = players.map((pl) => pl.getAttribute('name')?.trim() || pl.getAttribute('username')?.trim() || '').filter(Boolean)
    const winner = players.find((pl) => pl.getAttribute('win') === '1')
    const minutes = Number(p.getAttribute('length'))
    const quantity = Math.max(1, Number(p.getAttribute('quantity')) || 1)
    for (let n = 0; n < quantity; n++) {
      const play: BoardGamePlay = {
        id: `bgg-${p.getAttribute('id') ?? crypto.randomUUID()}${n ? `-${n}` : ''}`,
        date,
        players: names.length > 0 ? names : undefined,
        winner: winner ? (winner.getAttribute('name')?.trim() || winner.getAttribute('username')?.trim() || undefined) : undefined,
        minutes: minutes > 0 ? minutes : undefined,
        note: p.querySelector('comments')?.textContent?.trim() || undefined,
      }
      const list = out.get(gameId) ?? []
      list.push(play)
      out.set(gameId, list)
    }
  }
  return out
}

/** Every play a user logged (100 per page). */
export async function getPlays(token: string, username: string): Promise<Map<string, BoardGamePlay[]>> {
  const all = new Map<string, BoardGamePlay[]>()
  for (let page = 1; page <= 50; page++) {
    const doc = await bggXml(token, 'plays', [['username', username], ['page', String(page)]])
    const found = parsePlays(doc)
    for (const [id, list] of found) all.set(id, [...(all.get(id) ?? []), ...list])
    const total = Number(doc.querySelector('plays')?.getAttribute('total') ?? 0)
    if (found.size === 0 || page * 100 >= total) break
  }
  return all
}
