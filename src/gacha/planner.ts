import type { GachaBanner, GachaGame, GachaPlan } from '../types/gacha'
import type { PityState } from './pity'
import { pullsLeft, sparkLeft } from './pity'

export interface PullCurrency {
  cost: number
  currency: string
  tickets: string
}

export const PULL_CURRENCY: Record<string, PullCurrency> = {
  genshin: { cost: 160, currency: 'Primogems', tickets: 'Intertwined Fates' },
  hsr: { cost: 160, currency: 'Stellar Jade', tickets: 'Star Rail Special Passes' },
  zzz: { cost: 160, currency: 'Polychromes', tickets: 'Encrypted Master Tapes' },
  wuwa: { cost: 160, currency: 'Astrite', tickets: 'Radiant Tides' },
  arknights: { cost: 600, currency: 'Orundum', tickets: 'Headhunting Permits' },
  endfield: { cost: 500, currency: 'Oroberyl', tickets: 'Headhunting Permits' },
  nikke: { cost: 300, currency: 'Gems', tickets: 'Advanced Recruit Vouchers' },
  makedrama: { cost: 120, currency: 'Gems', tickets: 'Summon Tickets' },
}

export interface TicketKind { id: string; name: string; pulls: number; general?: boolean }

export const EXTRA_TICKETS: Record<string, TicketKind[]> = {
  genshin: [{ id: 'acquaint', name: 'Acquaint Fates', pulls: 1 }],
  hsr: [{ id: 'pass', name: 'Star Rail Passes', pulls: 1 }],
  zzz: [{ id: 'tape', name: 'Master Tapes', pulls: 1 }, { id: 'boopon', name: 'Boopons', pulls: 1 }],
  wuwa: [{ id: 'forging', name: 'Forging Tides', pulls: 1 }, { id: 'lustrous', name: 'Lustrous Tides', pulls: 1 }],
  arknights: [{ id: 'ten', name: 'Ten-roll Headhunting Permits', pulls: 10, general: true }, { id: 'kernel', name: 'Kernel Headhunting Permits', pulls: 1 }],
}

export function ticketKinds(game: Pick<GachaGame, 'preset' | 'plan'>): TicketKind[] {
  return [...(EXTRA_TICKETS[game.preset ?? ''] ?? []), ...(game.plan?.custom ?? []).map((c) => ({ id: c.id, name: c.name, pulls: c.pulls, general: c.general }))]
}

export function ticketPulls(game: Pick<GachaGame, 'preset' | 'plan'>, general: boolean): number {
  const plan = game.plan
  if (!plan) return 0
  return ticketKinds(game)
    .filter((k) => !!k.general === general)
    .reduce((n, k) => n + Math.max(0, Math.floor(plan.extra?.[k.id] ?? 0)) * Math.max(1, k.pulls), 0)
}

const GENERIC: PullCurrency = { cost: 160, currency: 'Currency', tickets: 'Tickets' }
export const currencyOf = (game: GachaGame): PullCurrency => PULL_CURRENCY[game.preset ?? ''] ?? GENERIC

export const emptyPlan = (game: GachaGame): GachaPlan => ({ currency: 0, tickets: 0, perPull: currencyOf(game).cost, daily: 0 })

export function daysUntil(date: string | undefined, now = new Date()): number {
  if (!date) return 0
  const end = new Date(date + 'T00:00')
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000))
}

export interface Available {
  now: number
  later: number
  days: number
}

export function availablePulls(plan: GachaPlan, now = new Date(), bonus = 0): Available {
  const per = plan.perPull > 0 ? plan.perPull : 1
  const days = daysUntil(plan.until, now)
  const pulls = (currency: number) => Math.floor(Math.max(0, currency) / per) + Math.max(0, Math.floor(plan.tickets)) + bonus
  return { now: pulls(plan.currency), later: pulls(plan.currency + Math.max(0, plan.daily) * days), days }
}

export interface BannerNeed {
  toTop: number | null
  toFeatured: number | null
}

export function bannerNeed(banner: GachaBanner, state: PityState): BannerNeed {
  const toTop = pullsLeft(banner, state) ?? null
  let toFeatured: number | null = banner.guarantee && toTop != null ? (state.guaranteed ? toTop : toTop + banner.hardPity) : null
  const spark = sparkLeft(banner, state)
  if (spark != null) toFeatured = toFeatured == null ? spark : Math.min(toFeatured, spark)
  if (banner.focus && toTop != null) {
    const focus = state.sinceStart >= banner.focus ? toTop : banner.focus - state.sinceStart + banner.hardPity
    toFeatured = toFeatured == null ? focus : Math.min(toFeatured, focus)
  }
  return { toTop, toFeatured }
}
