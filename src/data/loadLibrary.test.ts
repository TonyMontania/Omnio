import { describe, expect, it } from 'vitest'
import type { AnyItem, MusicArtist } from '../types'
import {
  assetSwap, mergeSavedSettings, migrateArtists, migrateItems, moveConcertsToArtists,
  renameGachaAssets, renameItemAssets, stripHowLongToBeat,
} from './loadLibrary'
import type { GachaGame } from '../types/gacha'
import { CATEGORIES } from '../categories'

const item = (over: Partial<AnyItem>): AnyItem => ({ id: 'x', categoryId: 'videojuegos', title: 'Game', createdAt: 0, ...over } as AnyItem)

describe('renameGachaAssets', () => {
  it('follows every gacha image the backend moved', () => {
    const swap = assetSwap([
      { from: 'Gacha/skills/Gin - Ice.webp', to: 'Gacha/MAD/Habilidades/Gin - Ice.webp' },
      { from: 'Gacha/portrait/Gin art.webp', to: 'Gacha/MAD/Retratos/Gin art.webp' },
      { from: 'Gacha/pulls/p.png', to: 'Gacha/MAD/Tiradas/p.png' },
    ])
    const game = {
      id: 'g', title: 'MAD', banners: [], pulls: [{ id: 'p', bannerId: 'b', count: 1, rarity: 5, createdAt: 0, image: 'Gacha/pulls/p.png' }],
      units: [{ id: 'u', name: 'Gin', kind: 'character', rarity: 3, baseCopies: 0, createdAt: 0, info: {
        source: 's', fetchedAt: 0, attributes: [], portrait: 'Gacha/portrait/Gin art.webp',
        skills: [{ kind: 'Skill', name: 'Ice', description: '', icon: 'Gacha/skills/Gin - Ice.webp' }], dupes: [{ level: 1, kind: '', name: 'x', description: '', icon: 'https://web/x.png' }],
      } }],
    } as unknown as GachaGame
    const out = renameGachaAssets(game, swap)
    const info = out.units![0].info!
    expect(info.skills[0].icon).toBe('Gacha/MAD/Habilidades/Gin - Ice.webp')
    expect(info.portrait).toBe('Gacha/MAD/Retratos/Gin art.webp')
    expect(info.dupes[0].icon).toBe('https://web/x.png')
    expect(out.pulls[0].image).toBe('Gacha/MAD/Tiradas/p.png')
  })
})

describe('migrateItems', () => {
  it('moves inline images to files and keeps everything else', async () => {
    const saved: string[] = []
    const saveImage = async (cat: string, kind: string) => { saved.push(`${cat}/${kind}`); return `${cat}/${kind}/file.jpg` }
    const { list, changed } = await migrateItems([item({ cover: 'data:image/png;base64,AA', bannerImage: 'games/banner/a.jpg' })], saveImage)
    expect(changed).toBe(true)
    expect(list[0].cover).toBe('videojuegos/cover/file.jpg')
    expect(list[0].bannerImage).toBe('games/banner/a.jpg')
    expect(saved).toEqual(['videojuegos/cover'])
  })

  it('upgrades the legacy devs string and the single game publisher', async () => {
    const legacy = item({}) as unknown as Record<string, unknown>
    legacy.devs = 'FromSoftware, Bandai'
    legacy.publisher = 'Bandai Namco'
    const { list, changed } = await migrateItems([legacy as unknown as AnyItem], async () => null)
    expect(changed).toBe(true)
    expect(list[0].devs).toEqual(['FromSoftware', 'Bandai'])
    expect(list[0].publishers).toEqual(['Bandai Namco'])
    expect((list[0] as unknown as Record<string, unknown>).publisher).toBeUndefined()
  })

  it('leaves the book publisher alone', async () => {
    const book = item({ categoryId: 'libros', publisher: 'Tor' } as Partial<AnyItem>)
    const { list, changed } = await migrateItems([book], async () => null)
    expect(changed).toBe(false)
    expect((list[0] as unknown as Record<string, unknown>).publisher).toBe('Tor')
  })
})

describe('migrateArtists', () => {
  it('saves inline photos under artists/', async () => {
    const artist: MusicArtist = { id: 'a', name: 'Radiohead', createdAt: 0, photo: 'data:image/png;base64,AA' }
    const { list } = await migrateArtists([artist], async (cat, kind) => `${cat}/${kind}/x.jpg`)
    expect(list[0].photo).toBe('artists/photo/x.jpg')
  })
})

describe('moveConcertsToArtists', () => {
  const concert = { id: 'c1', date: '2024-05-01', venue: 'Luna Park' }

  it('moves concerts to the matching artist without duplicates', () => {
    const artist: MusicArtist = { id: 'a', name: 'Radiohead', createdAt: 0, concerts: [{ ...concert, id: 'old' }] }
    const albums = [item({ categoryId: 'musica', artist: 'radiohead', concerts: [concert, { id: 'c2', date: '2024-06-01', venue: 'Movistar' }] } as Partial<AnyItem>)]
    const out = moveConcertsToArtists(albums, [artist])
    expect(out.artists[0].concerts?.map((c) => c.venue)).toEqual(['Luna Park', 'Movistar'])
    expect(out.items[0].concerts).toBeUndefined()
    expect(artist.concerts).toHaveLength(1)
  })

  it('creates the artist when it does not exist yet', () => {
    const albums = [item({ categoryId: 'musica', artist: 'Björk', concerts: [concert] } as Partial<AnyItem>)]
    const out = moveConcertsToArtists(albums, [], 123)
    expect(out.artists.map((a) => [a.name, a.createdAt, a.concerts?.length])).toEqual([['Björk', 123, 1]])
  })
})

describe('stripHowLongToBeat', () => {
  it('drops the stored times and leaves other fields', () => {
    const legacy = { ...item({ playTime: '12' }), hltbHours: 30 } as unknown as AnyItem
    const [out] = stripHowLongToBeat([legacy])
    expect('hltbHours' in out).toBe(false)
    expect(out.playTime).toBe('12')
  })
})

describe('mergeSavedSettings', () => {
  it('fills missing values from the defaults and keeps saved ones', () => {
    const merged = mergeSavedSettings({ theme: 'nord', gameFields: { playTime: false } as never })
    expect(merged.theme).toBe('nord')
    expect(merged.density).toBe('comfortable')
    expect(merged.gameFields.playTime).toBe(false)
    expect(merged.gameFields.title).toBe(true)
  })

  const NEW_IN_0_6 = ['light_novels', 'board_games', 'figures', 'tcg_cards']

  it('turns on the 0.6.0 libraries for lists saved before them', () => {
    const enabled = (saved: string[]) => [...(mergeSavedSettings({ enabledCategories: saved }).enabledCategories ?? [])].sort()
    expect(enabled(['anime', 'libros'])).toEqual(['anime', 'libros', 'donghua', ...NEW_IN_0_6].sort())
    expect(enabled(['libros'])).toEqual(['libros', ...NEW_IN_0_6].sort())
  })

  it('remembers every library once it has offered them', () => {
    const merged = mergeSavedSettings({ enabledCategories: ['libros'] })
    expect([...(merged.knownCategories ?? [])].sort()).toEqual(CATEGORIES.map((c) => c.id).sort())
    expect(mergeSavedSettings({}).knownCategories).toHaveLength(CATEGORIES.length)
  })

  it('keeps a library turned off after it was offered', () => {
    const all = CATEGORIES.map((c) => c.id)
    const merged = mergeSavedSettings({ enabledCategories: ['anime', 'libros'], knownCategories: all })
    expect(merged.enabledCategories).toEqual(['anime', 'libros'])
  })

  it('turns on a library the saved record has not seen yet', () => {
    const all = CATEGORIES.map((c) => c.id)
    const merged = mergeSavedSettings({ enabledCategories: ['libros'], knownCategories: all.filter((id) => id !== 'figures') })
    expect(merged.enabledCategories).toEqual(['libros', 'figures'])
  })
})

describe('asset renames', () => {
  it('rewrites every image path an item can hold', () => {
    const swap = assetSwap([{ from: 'old.jpg', to: 'new.jpg' }])
    const out = renameItemAssets(item({ cover: 'old.jpg', logoImage: 'keep.png', volumeCovers: [{ id: 'v1', number: '1', cover: 'old.jpg' }] }), swap)
    expect(out.cover).toBe('new.jpg')
    expect(out.logoImage).toBe('keep.png')
    expect(out.volumeCovers?.[0].cover).toBe('new.jpg')
  })
})
