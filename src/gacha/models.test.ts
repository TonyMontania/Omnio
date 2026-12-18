import { describe, expect, it } from 'vitest'
import { readArkModels, readArkSkins, readNikkeModels } from './models'
import { restingAnimation, touchAnimation, withModels } from './gallery'
import { atlasIsPremultiplied, atlasTextureUrls, spineRuntimeOf } from './spineRuntime'

const NIKKE = 'https://nikke-db.github.io/l2d'
const ARK = 'https://raw.githubusercontent.com/isHarryh/Ark-Models/main'

describe('NIKKE models', () => {
  const list = [
    { name: 'Rapi', id: 'c010' }, { name: 'Rapi_old', id: 'c010_01' }, { name: 'Rapi White Promise', id: 'c010_02' },
    { name: 'Rapi: Red Hood', id: 'c016' }, { name: 'Rapi: Red Hood Red Flavor', id: 'c016_01' },
    { name: 'Anis', id: 'c9021' }, { name: 'Anis', id: 'c012' }, { name: 'Rapi', id: 'c989' },
  ]

  it('lists a Nikke and her skins, named', () => {
    const items = readNikkeModels(list, 'rapi')
    expect(items.map((i) => i.caption)).toEqual(['Default', 'Old', 'White Promise'])
    expect(items[2].spine?.versions[0]).toMatchObject({ skel: `${NIKKE}/c010_02/c010_02_00.skel`, atlas: `${NIKKE}/c010_02/c010_02_00.atlas` })
    expect(readNikkeModels(list, 'Rapi: Red Hood').map((i) => i.caption)).toEqual(['Default', 'Red Flavor'])
  })

  it('takes the playable Nikke over story copies', () => {
    expect(readNikkeModels(list, 'Anis')[0].spine?.key).toBe('c012')
    expect(readNikkeModels(list, 'Nobody')).toEqual([])
  })
})

describe('Arknights models', () => {
  const op = (appellation: string, style: string, name = '') => ({
    type: 'Operator', style, appellation, skinGroupName: name, assetList: { '.skel': 'build.skel', '.atlas': 'build.atlas', '.png': 'build.png' },
  })
  const data = {
    storageDirectory: { Operator: 'models', DynIllust: 'models_illust' },
    data: {
      '002_amiya': op('Amiya', 'BuildingDefault'),
      '002_amiya_winter#1': op('Amiya', 'BuildingSkin', '忒斯特收藏/I'),
      '1001_amiya2_sale#16': op('Amiya', 'BuildingSkin', '忒斯特收藏/XVIII'),
      '1012_skadi2': op('Skadi the Corrupting Heart', 'BuildingDefault'),
      dyn_illust_1012_skadi2: { ...op('Skadi the Corrupting Heart', ''), type: 'DynIllust' },
      'dyn_illust_1012_skadi2_boc#4': { ...op('Skadi the Corrupting Heart', '', '斗争血脉/IV'), type: 'DynIllust' },
      '263_skadi': op('Skadi', 'BuildingDefault'),
    },
  }
  const names: Record<string, string> = { 'char_002_amiya@winter#1': 'Wintermessenger', 'char_1012_skadi2@boc#4': 'Sublimation' }

  it('lists an operator\'s dynamic illustrations and chibis, skins named in English', () => {
    const sections = readArkModels(data, 'Skadi the Corrupting Heart', (id) => names[id])
    expect(sections.map((s) => [s.title, s.items.map((i) => i.caption)])).toEqual([
      ['Dynamic illustrations', ['Default', 'Sublimation']],
      ['Chibis', ['Default']],
    ])
    expect(sections[0].items[1].spine?.versions[0].skel).toBe(`${ARK}/models_illust/dyn_illust_1012_skadi2_boc%234/build.skel`)
    expect(readArkModels(data, 'Skadi').flatMap((s) => s.items.map((i) => i.spine?.key))).toEqual(['263_skadi'])
  })

  it('keeps Amiya\'s other forms for the forms', () => {
    const own = readArkModels(data, 'Amiya', (id) => names[id])
    expect(own[0].items.map((i) => i.caption)).toEqual(['Default', 'Wintermessenger'])
    expect(readArkModels(data, 'Amiya (Guard)')[0].items.map((i) => i.spine?.key)).toEqual(['002_amiya', '002_amiya_winter#1', '1001_amiya2_sale#16'])
  })
})

describe('models in the gallery', () => {
  it('puts the models first, with the wiki\'s picture of the same name', () => {
    const wiki = { page: 'https://w/wiki/Rapi/Gallery', sections: [{ title: 'Outfits', items: [{ url: 'https://w/full.png', thumb: 'https://w/t.png', caption: 'Default' }] }] }
    const models = [{ title: 'Animated', items: [{ url: '', caption: 'Default' }, { url: '', caption: 'Old' }] }]
    const g = withModels(wiki, models, 'https://db')
    expect(g.page).toBe(wiki.page)
    expect(g.sections.map((s) => s.title)).toEqual(['Animated', 'Outfits'])
    expect(g.sections[0].items.map((i) => i.thumb)).toEqual(['https://w/t.png', undefined])
    expect(withModels(null, models, 'https://db').page).toBe('https://db')
  })

  it('rests and reacts the way each game\'s models do', () => {
    expect(restingAnimation(['Default', 'Interact', 'Relax', 'Sit', 'Sleep'])).toBe('Relax')
    expect(touchAnimation(['Default', 'Interact', 'Relax'])).toBe('Interact')
    expect(restingAnimation(['action', 'idle'])).toBe('idle')
    expect(touchAnimation(['action', 'idle'])).toBe('action')
  })
})

describe('Spine versions', () => {
  const header = (s: string) => new Uint8Array([0x1c, 0x9f, 0x22, 0x07, ...Array.from(s, (c) => c.charCodeAt(0)), 0, 0])
  it('reads the version a model was made with', () => {
    expect(spineRuntimeOf(header('3.8.99'))).toBe('3.8')
    expect(spineRuntimeOf(header('4.1.20'))).toBe('4.1')
    expect(spineRuntimeOf(header('4.2.37'))).toBe('4.2')
    expect(spineRuntimeOf(header('3.5.51'))).toBeUndefined()
  })
  it('tells premultiplied atlases', () => {
    expect(atlasIsPremultiplied('a.png\nsize:1024,1024\nfilter:Linear,Linear\npma:true\n')).toBe(true)
    expect(atlasIsPremultiplied('a.png\nsize: 1024,1024\nformat: RGBA8888\n')).toBe(false)
  })
  it('points pictures named with "#" to their address', () => {
    const atlas = '\nskin_boc#4.png\nsize: 2048,2048\nhead\n  rotate: false\n\nskin_boc#4_2.png\nsize: 512,512\n\nplain.png\n'
    expect(atlasTextureUrls('https://x/m/a%234/a%234.atlas', atlas)).toEqual({
      'https://x/m/a%234/skin_boc#4.png': 'https://x/m/a%234/skin_boc%234.png',
      'https://x/m/a%234/skin_boc#4_2.png': 'https://x/m/a%234/skin_boc%234_2.png',
    })
  })
})

describe('readArkSkins', () => {
  it('lists the base art, the elite 2 art and the outfits of one operator', () => {
    const skins = {
      'char_010_chen#1': { charId: 'char_010_chen', portraitId: 'char_010_chen_1', displaySkin: { skinName: null } },
      'char_010_chen#2': { charId: 'char_010_chen', portraitId: 'char_010_chen_2', displaySkin: { skinName: null } },
      'char_010_chen@nian#2': { charId: 'char_010_chen', portraitId: 'char_010_chen_nian#2', displaySkin: { skinName: 'Ageless Afterglow' } },
      'char_002_amiya#1': { charId: 'char_002_amiya', portraitId: 'char_002_amiya_1', displaySkin: {} },
    }
    expect(readArkSkins(skins, 'char_010_chen')).toEqual([
      { id: 'char_010_chen_1', name: 'Default' },
      { id: 'char_010_chen_2', name: 'Elite 2' },
      { id: 'char_010_chen_nian#2', name: 'Ageless Afterglow' },
    ])
  })
})
