import type { CSSProperties } from 'react'
import type { GachaFocus, GachaGame, GachaUnit } from '../types/gacha'

const RARITY_COLORS: Record<string, Record<number, string>> = {
  genshin: { 5: '#d99a4e', 4: '#9a7ad6', 3: '#5b8fc9' },
  hsr: { 5: '#d6a35c', 4: '#9d7be0', 3: '#5f9bd6' },
  zzz: { 5: '#ffb81c', 4: '#b65cff', 3: '#2fb6ff' },
  wuwa: { 5: '#f2c94c', 4: '#b98aff', 3: '#6fb3e8' },
  arknights: { 6: '#ff8a2a', 5: '#ffcf2e', 4: '#cfb2ff', 3: '#2fb8f0', 2: '#d6e04a', 1: '#a3a3a3' },
  endfield: { 6: '#ff6f2c', 5: '#ffd21f', 4: '#a678ff', 3: '#3fb6e8' },
  nikke: { 3: '#ffc94d', 2: '#c08bff', 1: '#6ab0ff' },
  makedrama: { 5: '#ff7ab8', 4: '#f5c542', 3: '#f5c542', 2: '#b9c2cf', 1: '#c98a5a' },
}

export function rarityColor(game: Pick<GachaGame, 'preset'>, rarity: number): string | undefined {
  return RARITY_COLORS[game.preset ?? '']?.[rarity]
}

export const AK_ARTS = 'https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/cn/assets/dyn/arts/'
export const AK_CLASS_ICON: Record<string, string> = {
  caster: 'caster', medic: 'medic', vanguard: 'pioneer', sniper: 'sniper', specialist: 'special', supporter: 'support', defender: 'tank', guard: 'warrior',
}

export const akElite = (n: number) => `${AK_ARTS}elite_hub/elite_${n}.png`
export const akPotential = (n: number) => `${AK_ARTS}potential_hub/potential_${n}.png`
export const akClass = (klass: string | undefined) => {
  const id = klass ? AK_CLASS_ICON[klass.toLowerCase()] : undefined
  return id ? `${AK_ARTS}profession_no_shadow_hub/icon_profession_${id}.png` : undefined
}
export const akPortrait = (id: string) => `${AK_ARTS}charportraits/${encodeURIComponent(id)}.png`
const akIllust = (charId: string, id: string) => `${AK_ARTS}characters/${charId}/${encodeURIComponent(id)}.png`

export const EF_IMAGES = 'https://endfield.wiki.gg/images/'
export const efFile = (name: string) => `${EF_IMAGES}${encodeURIComponent(name.trim().replace(/ /g, '_'))}.png`
export const efClass = (klass: string | undefined) => (klass ? efFile(/^support/i.test(klass) ? 'Support' : klass) : undefined)
export const efElement = (element: string | undefined) => (element ? efFile(element) : undefined)
export const EF_ELEMENT_COLOR: Record<string, string> = { heat: '#e8622a', cryo: '#3fa7d6', electric: '#d9b52b', nature: '#6aa83a', physical: '#8a8d96' }
export const efPotential = (n: number) => efFile(`Potential ${n}`)
export const efElite = (n: number) => efFile(`Elite ${n}`)

type ArtUnit = Pick<GachaUnit, 'portrait' | 'portraitPicked' | 'portraitFocus' | 'info' | 'sourceId' | 'skin' | 'elite' | 'name'>
const akId = (game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined) =>
  game.preset === 'arknights' && unit?.sourceId?.startsWith('char_') ? unit.sourceId : undefined
/** Games whose card art comes from the game itself; a portrait found on a wiki only fills in when that art is missing. */
const hasGameArt = (game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined) => !!akId(game, unit) || (game.preset === 'endfield' && !!unit?.name)

/** The picture the player chose for the card, if any. */
export function ownPortrait(game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined): string | undefined {
  if (!unit?.portrait || unit.portrait === unit.info?.portrait) return undefined
  if (hasGameArt(game, unit) && !unit.portraitPicked) return undefined
  return unit.portrait
}

const AK_PORTRAITS_ALT = 'https://raw.githubusercontent.com/yuanyan3060/ArknightsGameResource/main/portrait/'
export const DEFAULT_FOCUS: GachaFocus = { x: 50, y: 0, zoom: 1 }

/** Cover the frame, centred on the focus point and zoomed in around it. */
export function focusStyle(focus: GachaFocus): CSSProperties {
  const at = `${focus.x}% ${focus.y}%`
  return { objectFit: 'cover', objectPosition: at, transformOrigin: at, transform: focus.zoom > 1 ? `scale(${focus.zoom})` : 'none' }
}

/** The framing the player set for their own portrait, for UnitArt. */
export function artFocus(game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined): { src: string; style: CSSProperties } | undefined {
  const src = ownPortrait(game, unit)
  return src && unit?.portraitFocus ? { src, style: focusStyle(unit.portraitFocus) } : undefined
}

/** The portrait from the main asset mirror, then a second mirror that has newer outfits, then lower-cased, then the full illustration. */
export const akPortraits = (charId: string, id: string) => [
  akPortrait(id), `${AK_PORTRAITS_ALT}${encodeURIComponent(id)}.png`, akPortrait(id.toLowerCase()), akIllust(charId, id.toLowerCase()),
]
const efName = (unit: ArtUnit | undefined) => unit?.name?.replace(/\s*\(.*\)$/, '').trim()

export function cardArts(game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined): string[] {
  const id = akId(game, unit)
  const ef = game.preset === 'endfield' ? efName(unit) : undefined
  const list = [
    ownPortrait(game, unit),
    ...(id && unit?.skin ? akPortraits(id, unit.skin) : []),
    ...(id ? akPortraits(id, `${id}_${(unit?.elite ?? 0) >= 2 ? 2 : 1}`).slice(0, 2) : []),
    ...(id ? akPortraits(id, `${id}_1`).slice(0, 2) : []),
    ef ? efFile(`${ef} tooltip`) : undefined,
    ef && unit?.portrait ? unit.portrait : undefined,
    framedArt(game, unit?.info?.portrait),
    unit?.info?.portrait,
    unit?.portrait,
  ]
  return [...new Set(list.filter((x): x is string => !!x))]
}

export function heroArts(game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined): string[] {
  const id = akId(game, unit)
  const ef = game.preset === 'endfield' ? efName(unit) : undefined
  const list = [
    ownPortrait(game, unit),
    id && unit?.skin ? akIllust(id, unit.skin) : undefined,
    id && unit?.skin ? akIllust(id, unit.skin.toLowerCase()) : undefined,
    id ? akIllust(id, `${id}_${(unit?.elite ?? 0) >= 2 ? 2 : 1}`) : undefined,
    ef ? efFile(`${ef} Splash Art`) : undefined,
    unit?.info?.portrait,
    unit?.portrait,
  ]
  return [...new Set(list.filter((x): x is string => !!x))]
}

export function framedArt(game: Pick<GachaGame, 'preset'>, url: string | undefined): string | undefined {
  if (!url || game.preset !== 'arknights') return url
  return url.replace(/\/charavatars\/(char_[^/]+)\.png$/, '/charportraits/$1_1.png')
}

export const frameOf = (game: Pick<GachaGame, 'preset'>) => (game.preset && RARITY_COLORS[game.preset] ? game.preset : null)
