import type { GachaGame, GachaInfoEntry, GachaUnit, LevelRange } from '../types/gacha'
import { presetOf } from './presets'

export const skillRangeOf = (game: GachaGame): LevelRange | null => game.skillRange ?? null

export function skillCap(game: GachaGame, skill: Pick<GachaInfoEntry, 'kind'>): number | null {
  const range = skillRangeOf(game)
  if (!range) return null
  const spec = presetOf(game)?.skills
  const kind = skill.kind ?? ''
  if (spec?.fixed?.some((k) => k.toLowerCase() === kind.toLowerCase())) return null
  const cap = spec?.caps?.[kind]
  return Math.max(range.min, cap != null ? Math.min(cap, range.max) : range.max)
}

export const skillKey = (game: GachaGame, skill: Pick<GachaInfoEntry, 'kind' | 'name'>) =>
  (presetOf(game)?.skills?.byKind && skill.kind ? skill.kind : skill.name)

export function skillLevel(game: GachaGame, unit: GachaUnit | undefined, skill: Pick<GachaInfoEntry, 'kind' | 'name'>): number {
  const range = skillRangeOf(game)
  const cap = skillCap(game, skill)
  if (!range || cap == null) return 0
  const saved = unit?.skillLevels?.[skillKey(game, skill)]
  return Math.min(cap, Math.max(range.min, saved ?? range.min))
}

export function withSkillLevel(game: GachaGame, unit: GachaUnit, skill: Pick<GachaInfoEntry, 'kind' | 'name'>, level: number): Record<string, number> | undefined {
  const range = skillRangeOf(game)
  const cap = skillCap(game, skill)
  const next = { ...unit.skillLevels }
  const key = skillKey(game, skill)
  if (!range || cap == null) return unit.skillLevels
  const v = Math.min(cap, Math.max(range.min, Math.round(level)))
  if (v === range.min) delete next[key]
  else next[key] = v
  return Object.keys(next).length ? next : undefined
}

export const playerLevelLabel = (game: GachaGame) => presetOf(game)?.player?.label ?? 'Player level'

export function clampPlayerLevel(game: Pick<GachaGame, 'playerLevelMax'>, value: string | number | undefined): number | undefined {
  const n = Math.floor(Number(value))
  if (value === undefined || value === '' || !Number.isFinite(n) || n < 1) return undefined
  return game.playerLevelMax ? Math.min(game.playerLevelMax, n) : n
}
