// Wishlist prices: which games get checked, what a fresh price changes on
// the item, and when that is worth a notification. The lookups themselves
// run in the desktop app (deals:prices), through IsThereAnyDeal when a key
// is set, else CheapShark.

import type { AnyItem } from '../types'
import type { PriceWatch } from '../types/entities'
import { locale, t } from '../i18n'
import { steamAppIdFromLinks } from './steamAchievements'

/** How often a wishlist game's price is looked up again. */
export const PRICE_CHECK_MS = 20 * 3600_000

export interface DealQuery { title: string; steamAppId?: string }
export type DealResult = Omit<PriceWatch, 'checkedAt'> | null

export interface PriceSettings { itadApiKey?: string; priceCountry?: string }

export const isWishlisted = (it: AnyItem): boolean => it.categoryId === 'videojuegos' && !!it.wishlist

/** Wishlist games whose price is missing or older than a day, oldest first. */
export function dueForPriceCheck(items: AnyItem[], now = Date.now()): AnyItem[] {
  return items
    .filter((it) => isWishlisted(it) && (!it.priceWatch || now - it.priceWatch.checkedAt >= PRICE_CHECK_MS))
    .sort((a, b) => (a.priceWatch?.checkedAt ?? 0) - (b.priceWatch?.checkedAt ?? 0))
}

export const dealQuery = (it: AnyItem): DealQuery => ({ title: it.title, steamAppId: steamAppIdFromLinks(it.storeLinks) ?? undefined })

/** Asks the desktop app for prices; same order as `games`. */
export async function lookupPrices(games: AnyItem[], settings: PriceSettings): Promise<DealResult[]> {
  const country = settings.priceCountry?.trim() || regionOfLocale()
  const list = await window.ipcRenderer.invoke('deals:prices', games.map(dealQuery), settings.itadApiKey?.trim() || null, country)
  return Array.isArray(list) ? list as DealResult[] : []
}

export function regionOfLocale(): string {
  const m = /-([A-Z]{2})\b/.exec(navigator.language ?? '')
  return m ? m[1] : 'US'
}

export interface PriceDrop { id: string; title: string; before: PriceWatch; after: PriceWatch }

/**
 * What a round of lookups changes: the new price on each item, and the
 * games that got cheaper than the last price seen (same currency only).
 * A game with no deal found keeps its old price but gets the new date.
 */
export function applyPrices(games: AnyItem[], results: DealResult[], now = Date.now()): { patches: { id: string; patch: Partial<AnyItem> }[]; drops: PriceDrop[] } {
  const patches: { id: string; patch: Partial<AnyItem> }[] = []
  const drops: PriceDrop[] = []
  games.forEach((g, i) => {
    if (i >= results.length) return
    const r = results[i]
    const before = g.priceWatch
    if (!r || typeof r.price !== 'number') {
      if (before) patches.push({ id: g.id, patch: { priceWatch: { ...before, checkedAt: now } } })
      else patches.push({ id: g.id, patch: { priceWatch: undefined } })
      return
    }
    const after: PriceWatch = { ...r, checkedAt: now }
    patches.push({ id: g.id, patch: { priceWatch: after } })
    if (before && before.currency === after.currency && after.price < before.price - 0.005) drops.push({ id: g.id, title: g.title, before, after })
  })
  return { patches, drops }
}

export function formatPrice(amount: number | undefined, currency: string): string {
  if (amount == null) return ''
  try {
    return new Intl.NumberFormat(locale(), { style: 'currency', currency }).format(amount)
  } catch {
    return `${amount.toFixed(2)} ${currency}`
  }
}

/** "$9.99 at Steam (−60%)". */
export function priceLine(p: PriceWatch): string {
  const price = formatPrice(p.price, p.currency)
  const where = p.shop ? t('{price} at {shop}', { price, shop: p.shop }) : price
  return p.cut && p.cut >= 1 ? `${where} (−${Math.round(p.cut)}%)` : where
}

export function dropMessages(drops: PriceDrop[]): { title: string; body: string }[] {
  if (drops.length <= 3) {
    return drops.map((d) => ({
      title: d.title,
      body: t('Now {price}, was {before}.', { price: priceLine(d.after), before: formatPrice(d.before.price, d.before.currency) }),
    }))
  }
  return [{ title: t('{n} wishlist games are cheaper', { n: drops.length }), body: drops.map((d) => d.title).join(', ') }]
}
