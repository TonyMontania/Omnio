// Skill levels and the account's level. Each game sets the range its
// skills level in (editable per game); its preset knows the skills that
// don't level (passives, techniques) and kinds that stop lower
// (Make Drama's Burst at 5). The player level has a cap where the game
// has one, and none otherwise.

import type { GachaGame, GachaInfoEntry, GachaUnit, LevelRange } from '../types/gacha'
import { presetOf } from './presets'

/** The game's skill range, or null when its skills have no levels. */
export const skillRangeOf = (game: GachaGame): LevelRange | null => game.skillRange ?? null

/** Highest level a skill reaches, or null when it doesn't level. */
export function skillCap(game: GachaGame, skill: Pick<GachaInfoEntry, 'kind'>): number | null {
  const range = skillRangeOf(game)
  if (!range) return null
  const spec = presetOf(game)?.skills
  const kind = skill.kind ?? ''
  if (spec?.fixed?.some((k) => k.toLowerCase() === kind.toLowerCase())) return null
  const cap = spec?.caps?.[kind]
  return Math.max(range.min, cap != null ? Math.min(cap, range.max) : range.max)
}

/**
 * What a skill's level is stored under: its kind in games that level a
 * whole kind together (Zenless Zone Zero), its name everywhere else.
 */
export const skillKey = (game: GachaGame, skill: Pick<GachaInfoEntry, 'kind' | 'name'>) =>
  (presetOf(game)?.skills?.byKind && skill.kind ? skill.kind : skill.name)

/** A skill's level: the one saved, kept inside the range, or the lowest. */
export function skillLevel(game: GachaGame, unit: GachaUnit | undefined, skill: Pick<GachaInfoEntry, 'kind' | 'name'>): number {
  const range = skillRangeOf(game)
  const cap = skillCap(game, skill)
  if (!range || cap == null) return 0
  const saved = unit?.skillLevels?.[skillKey(game, skill)]
  return Math.min(cap, Math.max(range.min, saved ?? range.min))
}

/** The levels with one skill's changed; the lowest level isn't stored. */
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

/** What the game calls the account's level. */
export const playerLevelLabel = (game: GachaGame) => presetOf(game)?.player?.label ?? 'Player level'

/** A typed player level kept between 1 and the game's cap; undefined when empty. */
export function clampPlayerLevel(game: Pick<GachaGame, 'playerLevelMax'>, value: string | number | undefined): number | undefined {
  const n = Math.floor(Number(value))
  if (value === undefined || value === '' || !Number.isFinite(n) || n < 1) return undefined
  return game.playerLevelMax ? Math.min(game.playerLevelMax, n) : n
}
