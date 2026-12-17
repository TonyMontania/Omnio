export interface Tier {
  id: string
  label: string
  color: string
}

export interface TierList {
  id: string
  name: string
  categoryId: string
  tiers: Tier[]
  rows: Record<string, string[]>
  createdAt: number
  updatedAt?: number
}

export const TIER_COLORS = ['#ff7f7f', '#ffbf7f', '#ffdf7f', '#ffff7f', '#bfff7f', '#7fff7f', '#7fffff', '#7fbfff', '#bf7fff']

const uid = () => Math.random().toString(36).slice(2, 10)

export function newTier(index: number, label?: string): Tier {
  return { id: uid(), label: label ?? String.fromCharCode(65 + Math.min(index, 25)), color: TIER_COLORS[index % TIER_COLORS.length] }
}

export function newTierList(name: string, categoryId: string, now = Date.now()): TierList {
  const tiers = ['S', 'A', 'B', 'C', 'D'].map((l, i) => newTier(i, l))
  return { id: uid(), name, categoryId, tiers, rows: Object.fromEntries(tiers.map((t) => [t.id, []])), createdAt: now }
}

const touch = (list: TierList, now = Date.now()): TierList => ({ ...list, updatedAt: now })

export function tierOf(list: TierList, itemId: string): string | null {
  for (const [tierId, ids] of Object.entries(list.rows)) if (ids.includes(itemId)) return tierId
  return null
}

export function placeItem(list: TierList, itemId: string, tierId: string | null, beforeId?: string): TierList {
  const rows: Record<string, string[]> = {}
  for (const t of list.tiers) rows[t.id] = (list.rows[t.id] ?? []).filter((id) => id !== itemId)
  if (tierId && rows[tierId]) {
    const row = rows[tierId]
    const at = beforeId ? row.indexOf(beforeId) : -1
    if (at >= 0) row.splice(at, 0, itemId)
    else row.push(itemId)
  }
  return touch({ ...list, rows })
}

export function poolOf<T extends { id: string; categoryId: string }>(list: TierList, items: T[]): T[] {
  return list.categoryId === 'all' ? items : items.filter((i) => i.categoryId === list.categoryId)
}

export function unranked<T extends { id: string; categoryId: string }>(list: TierList, items: T[]): T[] {
  const placed = new Set(Object.values(list.rows).flat())
  return poolOf(list, items).filter((i) => !placed.has(i.id))
}

const STEPS = [4.5, 4, 3, 2, 0]

export function fillFromRatings<T extends { id: string; categoryId: string; rating?: number }>(list: TierList, items: T[]): TierList {
  const rows = Object.fromEntries(list.tiers.map((t) => [t.id, [...(list.rows[t.id] ?? [])]]))
  const rated = unranked(list, items).filter((i) => (i.rating ?? 0) > 0).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
  for (const it of rated) {
    const step = STEPS.findIndex((min, i) => (i === STEPS.length - 1 ? (it.rating ?? 0) > min : (it.rating ?? 0) >= min))
    const tier = list.tiers[Math.min(step, list.tiers.length - 1)]
    if (tier) rows[tier.id].push(it.id)
  }
  return touch({ ...list, rows })
}

export function addTier(list: TierList): TierList {
  const tier = newTier(list.tiers.length)
  return touch({ ...list, tiers: [...list.tiers, tier], rows: { ...list.rows, [tier.id]: [] } })
}

export function removeTier(list: TierList, tierId: string): TierList {
  const rows = { ...list.rows }
  delete rows[tierId]
  return touch({ ...list, tiers: list.tiers.filter((t) => t.id !== tierId), rows })
}

export function updateTier(list: TierList, tierId: string, patch: Partial<Omit<Tier, 'id'>>): TierList {
  return touch({ ...list, tiers: list.tiers.map((t) => (t.id === tierId ? { ...t, ...patch } : t)) })
}

export function withoutMissing(list: TierList, exists: (id: string) => boolean): TierList {
  const rows = Object.fromEntries(Object.entries(list.rows).map(([k, ids]) => [k, ids.filter(exists)]))
  return { ...list, rows }
}
