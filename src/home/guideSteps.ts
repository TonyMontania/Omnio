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
    s.mobile ? { id: 'sync', done: s.synced } : { id: 'backup', done: s.autoBackup },
  ]
}

export type GuideMode = 'auto' | 'shown' | 'hidden'

export function showGuide(mode: GuideMode | undefined, steps: GuideStep[], itemCount: number): boolean {
  if (mode === 'hidden') return false
  if (mode === 'shown') return true
  return steps.some((s) => !s.done) && itemCount < 50
}
