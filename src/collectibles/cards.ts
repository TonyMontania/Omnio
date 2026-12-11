// Trading card databases: Scryfall (Magic), Pokémon TCG API and
// YGOPRODeck (Yu-Gi-Oh!), read through the backend (`tcg:search`,
// `tcg:card`) into one shape: a printing of a card in a set.

import type { AnyItem } from '../types'
import type { CardGame } from '../types/collectibles'
import { localToday } from './plays'

export type DbCardGame = Exclude<CardGame, 'other'>

export interface CardHit {
  key: string
  game: DbCardGame
  /** The card's id in its database. */
  id: string
  name: string
  set?: string
  setCode?: string
  number?: string
  rarity?: string
  type?: string
  artist?: string
  image?: string
  /** YYYY-MM-DD. */
  released?: string
  text?: string
  price?: string
  foilPrice?: string
  currency?: string
}

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
const opt = (v: unknown) => str(v) || undefined
/** A price as typed in the editor: "1.5"; zero and junk are left out. */
const money = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? String(Math.round(n * 100) / 100) : undefined
}
const capital = (s: string | undefined) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : undefined)

// -- Scryfall (Magic) ---------------------------------------------------

export function fromScryfall(raw: unknown): CardHit | null {
  const c = obj(raw)
  const id = str(c.id)
  const name = str(c.name)
  if (!id || !name) return null
  const faces = arr(c.card_faces).map(obj)
  const prices = obj(c.prices)
  const usd = money(prices.usd), usdFoil = money(prices.usd_foil)
  const eur = money(prices.eur), eurFoil = money(prices.eur_foil)
  const inUsd = !!(usd || usdFoil)
  return {
    key: `magic:${id}`,
    game: 'magic',
    id,
    name,
    set: opt(c.set_name),
    setCode: opt(c.set)?.toUpperCase(),
    number: opt(c.collector_number),
    rarity: capital(opt(c.rarity)),
    type: opt(c.type_line),
    artist: opt(c.artist),
    image: opt(obj(c.image_uris).normal) ?? opt(obj(faces[0]?.image_uris).normal),
    released: opt(c.released_at),
    text: opt(c.oracle_text) ?? (faces.map((f) => str(f.oracle_text)).filter(Boolean).join('\n\n') || undefined),
    price: inUsd ? usd : eur,
    foilPrice: inUsd ? usdFoil : eurFoil,
    currency: inUsd ? 'USD' : eur || eurFoil ? 'EUR' : undefined,
  }
}

// -- Pokémon TCG API ----------------------------------------------------

/** Market prices: TCGplayer (USD) by finish, else Cardmarket (EUR). */
function pokemonPrices(c: Obj): Pick<CardHit, 'price' | 'foilPrice' | 'currency'> {
  const tp = obj(obj(c.tcgplayer).prices)
  const market = (k: string) => money(obj(tp[k]).market)
  const plain = market('normal') ?? market('1stEditionNormal') ?? market('unlimited')
  const foil = market('holofoil') ?? market('reverseHolofoil') ?? market('1stEditionHolofoil') ?? market('unlimitedHolofoil')
  if (plain || foil) return { price: plain ?? foil, foilPrice: foil, currency: 'USD' }
  const cm = obj(obj(c.cardmarket).prices)
  const avg = money(cm.averageSellPrice) ?? money(cm.trendPrice)
  return avg ? { price: avg, foilPrice: money(cm.reverseHoloSell), currency: 'EUR' } : {}
}

export function fromPokemon(raw: unknown): CardHit | null {
  const c = obj(raw)
  const id = str(c.id)
  const name = str(c.name)
  if (!id || !name) return null
  const set = obj(c.set)
  const subtypes = arr(c.subtypes).map(str).filter(Boolean)
  return {
    key: `pokemon:${id}`,
    game: 'pokemon',
    id,
    name,
    set: opt(set.name),
    setCode: opt(set.ptcgoCode) ?? opt(set.id)?.toUpperCase(),
    number: opt(c.number),
    rarity: opt(c.rarity),
    type: [str(c.supertype), ...subtypes].filter(Boolean).join(' · ') || undefined,
    artist: opt(c.artist),
    image: opt(obj(c.images).large) ?? opt(obj(c.images).small),
    released: opt(set.releaseDate)?.replace(/\//g, '-'),
    text: opt(c.flavorText),
    ...pokemonPrices(c),
  }
}

// -- YGOPRODeck (Yu-Gi-Oh!) ---------------------------------------------

/** One hit per printing (set) of each card; cards never printed in a set give one hit. */
export function fromYgo(raw: unknown): CardHit[] {
  const c = obj(raw)
  const id = str(c.id)
  const name = str(c.name)
  if (!id || !name) return []
  const image = opt(obj(arr(c.card_images)[0]).image_url)
  const prices = obj(arr(c.card_prices)[0])
  const base: CardHit = {
    key: `yugioh:${id}`,
    game: 'yugioh',
    id,
    name,
    type: [str(c.type), str(c.race)].filter(Boolean).join(' · ') || undefined,
    image,
    text: opt(c.desc),
    price: money(prices.tcgplayer_price) ?? money(prices.cardmarket_price),
    currency: money(prices.tcgplayer_price) ? 'USD' : money(prices.cardmarket_price) ? 'EUR' : undefined,
  }
  const sets = arr(c.card_sets).map(obj)
  if (sets.length === 0) return [base]
  return sets.map((s) => {
    const code = str(s.set_code)
    const setPrice = money(s.set_price)
    return {
      ...base,
      key: `yugioh:${id}:${code}`,
      set: opt(s.set_name),
      setCode: code.split('-')[0] || undefined,
      number: code || undefined,
      rarity: opt(s.set_rarity),
      price: setPrice ?? base.price,
      currency: setPrice ? 'USD' : base.currency,
    }
  })
}

// -- Search and refresh ---------------------------------------------------

export function parseResults(game: DbCardGame, raw: unknown): CardHit[] {
  if (!raw) return []
  const data = arr(obj(raw).data)
  if (game === 'magic') return data.map(fromScryfall).filter((h): h is CardHit => !!h)
  if (game === 'pokemon') return data.map(fromPokemon).filter((h): h is CardHit => !!h)
  return data.flatMap(fromYgo)
}

export async function searchCards(game: DbCardGame, query: string): Promise<CardHit[]> {
  const raw = await window.ipcRenderer.invoke('tcg:search', game, query, null)
  return parseResults(game, raw).slice(0, 60)
}

/** What a card fills in the editor. */
export function cardPatch(hit: CardHit, foil = false): Partial<AnyItem> {
  const price = foil ? hit.foilPrice ?? hit.price : hit.price
  return {
    title: hit.name,
    description: hit.text,
    releaseDate: hit.released,
    cardGame: hit.game,
    cardSet: hit.set,
    cardSetCode: hit.setCode,
    cardNumber: hit.number,
    cardRarity: hit.rarity,
    cardType: hit.type,
    cardArtist: hit.artist,
    cardApiId: hit.id,
    cardPrice: price,
    cardPriceCurrency: price ? hit.currency : undefined,
    cardPriceAt: price ? localToday() : undefined,
  }
}

/** Today's market price of a card in the library, or null if its database doesn't list one. */
export async function currentPrice(item: Pick<AnyItem, 'cardGame' | 'cardApiId' | 'cardNumber' | 'cardFoil'>): Promise<Pick<AnyItem, 'cardPrice' | 'cardPriceCurrency' | 'cardPriceAt'> | null> {
  const game = item.cardGame
  if (!item.cardApiId || !game || game === 'other') return null
  const raw = await window.ipcRenderer.invoke('tcg:card', game, item.cardApiId, null)
  const hits = game === 'magic' ? [fromScryfall(raw)] : game === 'pokemon' ? [fromPokemon(obj(raw).data)] : arr(obj(raw).data).flatMap(fromYgo)
  const list = hits.filter((h): h is CardHit => !!h)
  const hit = list.find((h) => game !== 'yugioh' || !item.cardNumber || h.number === item.cardNumber) ?? list[0]
  const price = hit ? (item.cardFoil ? hit.foilPrice ?? hit.price : hit.price) : undefined
  if (!hit || !price) return null
  return { cardPrice: price, cardPriceCurrency: hit.currency, cardPriceAt: localToday() }
}

/** Value of a card entry: market price × copies. */
export function cardValue(item: Pick<AnyItem, 'cardPrice' | 'cardQuantity'>): number {
  const price = Number(item.cardPrice)
  const qty = Math.max(1, Number(item.cardQuantity) || 1)
  return Number.isFinite(price) && price > 0 ? price * qty : 0
}
