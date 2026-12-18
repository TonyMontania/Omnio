import type { GachaGame } from '../types/gacha'
import { availablePulls, currencyOf, ticketPulls } from './planner'

export type GachaField = 'pulls' | 'tops' | 'level' | 'currency' | 'tickets' | 'available' | 'accounts' | 'roster' | 'avgPity' | 'fifty' | 'lastPull'

export const GACHA_FIELDS: { id: GachaField; label: string; card: boolean; hero: boolean }[] = [
  { id: 'pulls', label: 'Pulls', card: true, hero: true },
  { id: 'level', label: 'Player level', card: true, hero: true },
  { id: 'currency', label: 'Currency', card: true, hero: true },
  { id: 'tickets', label: 'Tickets', card: true, hero: true },
  { id: 'available', label: 'Pulls you have', card: true, hero: true },
  { id: 'tops', label: 'Top pulls', card: true, hero: true },
  { id: 'avgPity', label: 'Average pity', card: false, hero: true },
  { id: 'fifty', label: '50/50 won', card: false, hero: true },
  { id: 'roster', label: 'On the roster', card: true, hero: true },
  { id: 'accounts', label: 'Accounts', card: true, hero: false },
  { id: 'lastPull', label: 'Last pull', card: true, hero: false },
]

export const DEFAULT_HIDDEN: GachaField[] = ['tickets', 'lastPull', 'roster']
const KEY = 'omnio.gachaHiddenFields'

export function loadHidden(): Set<GachaField> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as GachaField[] | null
    return new Set(Array.isArray(v) ? v : DEFAULT_HIDDEN)
  } catch {
    return new Set(DEFAULT_HIDDEN)
  }
}

export function saveHidden(hidden: Set<GachaField>) {
  try { localStorage.setItem(KEY, JSON.stringify([...hidden])) } catch {}
}

export interface Wallet { currency: number; currencyName: string; tickets: number; ticketName: string; available: number }

export function walletOf(game: GachaGame): Wallet | null {
  const plan = game.plan
  if (!plan) return null
  const cur = currencyOf(game)
  const tickets = Math.max(0, Math.floor(plan.tickets)) + ticketPulls(game, true) + ticketPulls(game, false)
  return {
    currency: plan.currency, currencyName: cur.currency,
    tickets, ticketName: cur.tickets,
    available: availablePulls(plan, new Date(), ticketPulls(game, true)).now,
  }
}

export interface RosterFilters { rarities: number[]; elements: string[]; classes: string[]; show: 'all' | 'owned' | 'missing' }
export const NO_FILTERS: RosterFilters = { rarities: [], elements: [], classes: [], show: 'all' }
export const filterCount = (f: RosterFilters) => f.rarities.length + f.elements.length + f.classes.length + (f.show !== 'all' ? 1 : 0)
