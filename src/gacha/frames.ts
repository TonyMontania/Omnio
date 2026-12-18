import type { GachaGame, GachaUnit } from '../types/gacha'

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

type ArtUnit = Pick<GachaUnit, 'portrait' | 'info' | 'sourceId' | 'skin' | 'elite'>
const akId = (game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined) =>
  game.preset === 'arknights' && unit?.sourceId?.startsWith('char_') ? unit.sourceId : undefined
const ownPortrait = (unit: ArtUnit | undefined) => (unit?.portrait && unit.portrait !== unit.info?.portrait ? unit.portrait : undefined)

export function cardArts(game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined): string[] {
  const id = akId(game, unit)
  const list = [
    ownPortrait(unit),
    id && unit?.skin ? akPortrait(unit.skin) : undefined,
    id ? akPortrait(`${id}_${(unit?.elite ?? 0) >= 2 ? 2 : 1}`) : undefined,
    id ? akPortrait(`${id}_1`) : undefined,
    framedArt(game, unit?.info?.portrait),
    unit?.info?.portrait,
  ]
  return [...new Set(list.filter((x): x is string => !!x))]
}

export function heroArts(game: Pick<GachaGame, 'preset'>, unit: ArtUnit | undefined): string[] {
  const id = akId(game, unit)
  const list = [
    ownPortrait(unit),
    id && unit?.skin ? akIllust(id, unit.skin) : undefined,
    id ? akIllust(id, `${id}_${(unit?.elite ?? 0) >= 2 ? 2 : 1}`) : undefined,
    unit?.info?.portrait,
  ]
  return [...new Set(list.filter((x): x is string => !!x))]
}

export function framedArt(game: Pick<GachaGame, 'preset'>, url: string | undefined): string | undefined {
  if (!url || game.preset !== 'arknights') return url
  return url.replace(/\/charavatars\/(char_[^/]+)\.png$/, '/charportraits/$1_1.png')
}

export const frameOf = (game: Pick<GachaGame, 'preset'>) => (game.preset && RARITY_COLORS[game.preset] ? game.preset : null)
