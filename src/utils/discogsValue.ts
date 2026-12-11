// What your records are worth on Discogs: the lowest price each release
// is for sale at, and Discogs' own estimate for the whole collection.

import type { AnyItem } from '../types'

export interface DiscogsPrice { value?: number; currency?: string; forSale: number; checkedAt: string }
export interface CollectionEstimate { minimum?: string; median?: string; maximum?: string }

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const norm = (s: string) => s.toLowerCase().replace(/\s*\(\d+\)\s*$/, '').normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '')

/** Marketplace stats: how many copies are for sale and the lowest price. */
export function readStats(raw: unknown, today: string): DiscogsPrice {
  const r = obj(raw)
  const low = obj(r.lowest_price)
  return {
    value: typeof low.value === 'number' ? low.value : undefined,
    currency: typeof low.currency === 'string' ? low.currency : undefined,
    forSale: typeof r.num_for_sale === 'number' ? r.num_for_sale : 0,
    checkedAt: today,
  }
}

export function readEstimate(raw: unknown): CollectionEstimate {
  const r = obj(raw)
  const s = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined)
  return { minimum: s(r.minimum), median: s(r.median), maximum: s(r.maximum) }
}

/** Discogs release ids for Music albums, matched by artist and title. */
export function matchReleases(items: AnyItem[], releases: unknown[]): Map<string, number> {
  const byKey = new Map<string, number>()
  for (const raw of releases) {
    const r = obj(raw)
    const info = obj(r.basic_information)
    const id = typeof r.id === 'number' ? r.id : info.id
    const title = typeof info.title === 'string' ? info.title : ''
    const artist = Array.isArray(info.artists) ? String(obj(info.artists[0]).name ?? '') : ''
    if (typeof id === 'number' && title) byKey.set(`${norm(artist)}|${norm(title)}`, id)
  }
  const out = new Map<string, number>()
  for (const it of items) {
    if (it.categoryId !== 'musica' || it.discogsId) continue
    const id = byKey.get(`${norm(it.artist ?? '')}|${norm(it.title)}`)
    if (id) out.set(it.id, id)
  }
  return out
}

/** Sum of lowest prices per currency, most valuable first. */
export function totals(items: AnyItem[]): { currency: string; value: number }[] {
  const sums = new Map<string, number>()
  for (const it of items) {
    const p = it.discogsPrice
    if (p?.value != null && p.currency) sums.set(p.currency, (sums.get(p.currency) ?? 0) + p.value)
  }
  return [...sums.entries()].map(([currency, value]) => ({ currency, value: Math.round(value * 100) / 100 })).sort((a, b) => b.value - a.value)
}

export function money(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value)
  } catch {
    return `${value.toFixed(2)} ${currency}`
  }
}
