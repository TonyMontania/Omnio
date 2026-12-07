// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { parseWiki, parseWikis, wikisOf, fetchPortraits } from './wikiImages'
import type { GachaGame } from '../types/gacha'

const game = (o: Partial<GachaGame>): GachaGame => ({ id: 'g', title: 'G', banners: [], pulls: [], createdAt: 0, ...o } as GachaGame)

describe('wiki addresses', () => {
  it('takes the wiki from any of its pages', () => {
    expect(parseWiki('https://genshin-impact.fandom.com/wiki/Hu_Tao')).toBe('genshin-impact')
    expect(parseWiki('https://arknights.wiki.gg/wiki/Amiya?action=edit')).toBe('arknights.wiki.gg')
    expect(parseWiki('https://www.bluearchive.wiki/wiki/Shiroko#Skills')).toBe('bluearchive.wiki')
    expect(parseWiki('genshin-impact')).toBe('genshin-impact')
  })

  it('splits a pasted list and drops repeats', () => {
    expect(parseWikis('genshin-impact.fandom.com/wiki/A, https://genshin-impact.fandom.com\narknights.wiki.gg')).toEqual(['genshin-impact', 'arknights.wiki.gg'])
  })

  it('uses the game\'s own wikis, then the old single one, then the preset\'s', () => {
    expect(wikisOf(game({ wikis: ['a', 'b.wiki.gg'], wiki: 'a' }))).toEqual(['a', 'b.wiki.gg'])
    expect(wikisOf(game({ wiki: 'solo' }))).toEqual(['solo'])
    expect(wikisOf(game({ preset: 'genshin' }))).toEqual(['genshin-impact'])
    expect(wikisOf(game({}))).toEqual([])
  })
})

describe('fetchPortraits', () => {
  afterEach(() => { delete (window as { ipcRenderer?: unknown }).ipcRenderer })

  it('looks up on the next wiki what the first did not have', async () => {
    const calls: [string, string[]][] = []
    const invoke = vi.fn(async (ch: string, ...a: unknown[]) => {
      if (ch === 'fandom:page-images') {
        const [wiki, names] = a as [string, string[]]
        calls.push([wiki, names])
        if (wiki === 'down') return { ok: false, error: 'HTTP 500' }
        return { ok: true, data: { images: wiki === 'first' ? { Amiya: 'u1' } : { Kal: 'u2', Amiya: 'other' } } }
      }
      return { ok: true, path: `gacha/${String(a[0])}.png` }
    })
    ;(window as unknown as { ipcRenderer: unknown }).ipcRenderer = { invoke }
    const e = (name: string) => ({ key: name.toLowerCase(), name, kind: 'character', rarity: 6, copies: 1, pulled: 1 }) as never
    const { found, error } = await fetchPortraits(['down', 'first', 'second'], [e('Amiya'), e('Kal')])
    expect(error).toBeUndefined()
    expect(calls).toEqual([['down', ['Amiya', 'Kal']], ['first', ['Amiya', 'Kal']], ['second', ['Kal']]])
    expect(found).toEqual([{ key: 'amiya', path: 'gacha/u1.png' }, { key: 'kal', path: 'gacha/u2.png' }])
  })

  it('reports an error when no wiki answers', async () => {
    (window as unknown as { ipcRenderer: unknown }).ipcRenderer = { invoke: async () => ({ ok: false, error: 'offline' }) }
    expect(await fetchPortraits(['a', 'b'], [{ key: 'x', name: 'X', kind: 'character', rarity: 5, copies: 1, pulled: 1 } as never])).toEqual({ found: [], error: 'offline' })
  })
})
