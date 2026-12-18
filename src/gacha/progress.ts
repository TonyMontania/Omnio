import type { GachaGame, GachaUnit } from '../types/gacha'

export interface Progress { phase: string; caps: number[] }

const AK_CAPS: Record<number, number[]> = { 6: [50, 80, 90], 5: [50, 70, 80], 4: [45, 60, 70], 3: [40, 55], 2: [30], 1: [30] }

const PROGRESS: Record<string, (rarity: number) => number[]> = {
  arknights: (r) => AK_CAPS[r] ?? AK_CAPS[6],
  endfield: () => [20, 40, 60, 80, 90],
  genshin: () => [20, 40, 50, 60, 70, 80, 90],
  hsr: () => [20, 30, 40, 50, 60, 70, 80],
  zzz: () => [10, 20, 30, 40, 50, 60],
  wuwa: () => [20, 40, 50, 60, 70, 80, 90],
}

const PHASE: Record<string, string> = { arknights: 'Elite', endfield: 'Elite', zzz: 'Promotion' }

export function progressOf(game: Pick<GachaGame, 'preset'>, rarity: number): Progress | null {
  const caps = PROGRESS[game.preset ?? '']?.(rarity)
  return caps ? { phase: PHASE[game.preset ?? ''] ?? 'Ascension', caps } : null
}

export function phaseOf(p: Progress, unit: Pick<GachaUnit, 'elite' | 'level'> | undefined): number {
  if (unit?.elite != null) return Math.min(Math.max(0, unit.elite), p.caps.length - 1)
  const level = unit?.level ?? 1
  const i = p.caps.findIndex((cap) => level <= cap)
  return i < 0 ? p.caps.length - 1 : i
}

export const levelCap = (p: Progress, phase: number) => p.caps[Math.min(phase, p.caps.length - 1)]

export function fitLevel(p: Progress, phase: number, level: number): number {
  return Math.min(Math.max(1, Math.floor(level) || 1), levelCap(p, phase))
}
