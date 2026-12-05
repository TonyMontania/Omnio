// Steps of the "Getting started" card on Home. Each one ticks itself off
// from what's already in the library, so there's nothing to mark by hand.

import type { Item } from '../types'

export type GuideStepId = 'add' | 'fetch' | 'rate' | 'home' | 'backup' | 'sync'

export type GuideState = {
  items: Item[]
  homeCustomized: boolean
  autoBackup: boolean
  synced: boolean
  mobile: boolean
}

export type GuideStep = { id: GuideStepId; done: boolean }

export function guideSteps(s: GuideState): GuideStep[] {
  return [
    { id: 'add', done: s.items.length > 0 },
    { id: 'fetch', done: s.items.some((i) => !!i.cover) },
    { id: 'rate', done: s.items.some((i) => (i.rating ?? 0) > 0) },
    { id: 'home', done: s.homeCustomized },
    // Phones back up by syncing with a PC; the PC keeps the backups.
    s.mobile ? { id: 'sync', done: s.synced } : { id: 'backup', done: s.autoBackup },
  ]
}

export type GuideMode = 'auto' | 'shown' | 'hidden'

/** Whether the card shows. On its own it stays out of the way of libraries that are already well under way. */
export function showGuide(mode: GuideMode | undefined, steps: GuideStep[], itemCount: number): boolean {
  if (mode === 'hidden') return false
  if (mode === 'shown') return true
  return steps.some((s) => !s.done) && itemCount < 50
}
