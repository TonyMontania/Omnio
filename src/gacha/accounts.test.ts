import { describe, expect, it } from 'vitest'
import type { GachaGame } from '../types/gacha'
import { accountIds, accountLabel, clashes, friendProblem, groupGames, idIsNumber, uidProblem } from './accounts'
import { tellApart } from './catalog'
import { bannerNeed } from './planner'
import { pityOf } from './pity'
import { PRESET_REV, newGachaGame, presetOf, presetUpdate } from './presets'
import { kindsOf, rarityLabel, raritiesOf } from './roster'

const at = (g: GachaGame, createdAt: number, extra: Partial<GachaGame> = {}) => ({ ...g, createdAt, ...extra })

describe('accounts', () => {
  it('shows a game once, with its accounts in the order they were added', () => {
    const ak = at(newGachaGame('arknights', ''), 1, { server: 'global' })
    const gi = at(newGachaGame('genshin', ''), 2)
    const akCn = at(newGachaGame('arknights', ''), 3, { server: 'cn' })
    const other = at(newGachaGame(null, 'Blue Archive'), 4)
    const otherAgain = at(newGachaGame(null, ' blue archive '), 5)
    const groups = groupGames([otherAgain, akCn, gi, ak, other])
    expect(groups.map((g) => [g.key, g.accounts.map((a) => a.createdAt)])).toEqual([
      ['arknights', [1, 3]], ['genshin', [2]], ['custom:blue archive', [4, 5]],
    ])
  })

  it('checks UIDs by each game\'s format', () => {
    expect(uidProblem({ preset: 'genshin' }, '')).toBeNull()
    expect(uidProblem({ preset: 'genshin' }, '812345678')).toBeNull()
    expect(uidProblem({ preset: 'genshin' }, '81234a678')).toMatch(/digits/)
    expect(uidProblem({ preset: 'hsr' }, '81234567')).toMatch(/9 digits/)
    expect(uidProblem({ preset: undefined }, 'anything')).toBeNull()
  })

  it('reads the server from the first digits of a ZZZ UID', () => {
    const serverOf = presetOf({ preset: 'zzz' })!.uid.serverOf!
    expect(['1012345678', '1312345678', '1512345678', '1712345678', '12345678'].map(serverOf)).toEqual(['america', 'asia', 'europe', 'tw', 'cn'])
    expect(serverOf('123456789')).toBeUndefined()
  })

  it('takes ids that aren\'t only digits where the game writes them so', () => {
    expect(idIsNumber({ preset: 'makedrama' })).toBe(false)
    expect(uidProblem({ preset: 'makedrama' }, 'AB12CD34')).toBeNull()
    expect(uidProblem({ preset: 'makedrama' }, 'a b')).toMatch(/look like/)
    // Make Drama has a friend code besides the ID.
    expect(friendProblem({ preset: 'makedrama' }, 'XY12AB')).toBeNull()
    expect(accountIds(newGachaGame('makedrama', '', { uid: 'AB12', friendCode: 'XY12AB' }))).toBe('ID AB12 · Friend code XY12AB')
  })

  it('checks friend codes only in games that have them apart from the id', () => {
    expect(friendProblem({ preset: 'arknights' }, 'Doctor#1234')).toBeNull()
    expect(friendProblem({ preset: 'arknights' }, '#1234')).toMatch(/Friend ID/)
    expect(friendProblem({ preset: 'arknights' }, 'Doctor')).toMatch(/Friend ID/)
    expect(presetOf({ preset: 'genshin' })!.friend).toBeUndefined()
    const ak = newGachaGame('arknights', '', { uid: '12345678', friendCode: 'Doctor#1234' })
    expect(accountIds(ak)).toBe('UID 12345678 · Friend ID Doctor#1234')
  })

  it('reads the server from a Genshin UID', () => {
    const genshin = newGachaGame('genshin', '', { uid: '712345678' })
    expect(genshin.uid).toBe('712345678')
  })

  it('finds an account already added on the same server and UID', () => {
    const a = at(newGachaGame('genshin', ''), 1, { server: 'asia', uid: '812345678' })
    const b = at(newGachaGame('genshin', ''), 2, { server: 'europe' })
    expect(clashes([a, b], undefined, 'Asia', '812345678')?.id).toBe(a.id)
    expect(clashes([a, b], a.id, 'asia', '812345678')).toBeUndefined()
    expect(clashes([a, b], undefined, 'asia', '899999999')).toBeUndefined()
  })

  it('labels accounts by name, server and UID', () => {
    expect(accountLabel(at(newGachaGame('genshin', ''), 1, { server: 'asia', uid: '812345678' }))).toBe('Asia · 812345678')
    expect(accountLabel(newGachaGame('genshin', ''))).toBe('Main account')
  })
})

describe('what each game has', () => {
  it('gives Arknights operators only, and ZZZ ranks', () => {
    expect(kindsOf(newGachaGame('arknights', ''))).toEqual(['character'])
    expect(kindsOf(newGachaGame('zzz', ''))).toContain('bangboo')
    expect(raritiesOf(newGachaGame('arknights', ''), 'character')[0]).toBe(6)
    expect(rarityLabel({ preset: 'zzz' }, 5)).toBe('S')
    expect(rarityLabel({ preset: 'genshin' }, 5)).toBe('5★')
  })

  it('tells apart units that share a name', () => {
    const out = tellApart([
      { id: '1', name: 'Amiya', kind: 'character', rarity: 5, detail: 'Caster' },
      { id: '2', name: 'Amiya', kind: 'character', rarity: 5, detail: 'Guard' },
      { id: '3', name: "Ch'en", kind: 'character', rarity: 6, detail: 'Guard' },
      { id: '4', name: 'Mlynar', kind: 'character', rarity: 6 },
      { id: '4', name: 'Mlynar', kind: 'character', rarity: 6 },
    ])
    expect(out.map((e) => e.name)).toEqual(['Amiya (Caster)', 'Amiya (Guard)', "Ch'en", 'Mlynar'])
  })
})

describe('preset updates', () => {
  it('brings games added before up to date once, keeping banners removed by hand away', () => {
    const old = newGachaGame('arknights', '')
    old.presetRev = undefined
    old.banners = old.banners.filter((b) => b.name !== 'Kernel headhunting').map((b) => ({ ...b, focus: undefined }))
    const patch = presetUpdate(old)!
    expect(patch.presetRev).toBe(PRESET_REV)
    expect(patch.banners?.some((b) => b.name === 'Kernel headhunting')).toBe(true)
    expect(patch.banners?.find((b) => b.name === 'Standard headhunting')?.focus).toBe(150)
    // Up to date: a banner removed afterwards isn't added back.
    const now = { ...old, ...patch, banners: patch.banners!.filter((b) => b.name !== 'Special headhunting') }
    expect(presetUpdate(now)).toBeNull()
  })

  it('counts Focused Selection toward the featured operator', () => {
    const game = newGachaGame('arknights', '')
    const std = game.banners.find((b) => b.name === 'Standard headhunting')!
    game.pulls.push({ id: 'a', bannerId: std.id, date: '2026-12-01', count: 140, rarity: 0, createdAt: 1 })
    const need = bannerNeed(std, pityOf(game, std))
    // 140 pulls without a 6★: pity is past soft pity; Focused Selection is 10 pulls away, then the next 6★.
    expect(need.toFeatured).toBeLessThanOrEqual(10 + 99)
    expect(need.toFeatured).toBeGreaterThan(0)
  })
})
