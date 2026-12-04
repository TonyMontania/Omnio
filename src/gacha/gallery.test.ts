// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { fullSize, galleryTitles, hasGallery, isArtSection, readMadGallery, readWikiGallery } from './gallery'

const FANDOM = 'https://static.wikia.nocookie.net/x/images/a/ab'

describe('wiki galleries', () => {
  it('reads the art of a Fandom gallery in its sections, tabs included', () => {
    const html = `
      <div class="custom-tabs"><a href="/wiki/Rapi"><img src="${FANDOM}/Tab.png/revision/latest/scale-to-width-down/185" width="185" height="185"></a></div>
      <h2><span class="mw-headline">Animations</span><span class="mw-editsection">[edit]</span></h2>
      <h3><span class="mw-headline">Character Screen Animations</span></h3>
      <div class="wikia-gallery-item">
        <img src="data:image/gif;base64,R0l" data-src="${FANDOM}/Idle.gif/revision/latest/scale-to-width-down/185?cb=1" width="185" height="104" data-caption="Idle">
        <noscript><img src="${FANDOM}/Idle.gif/revision/latest/scale-to-width-down/185?cb=1" width="185" height="104"></noscript>
        <div class="lightbox-caption">Idle 1</div>
      </div>
      <h3><span class="mw-headline">Normal Attack</span></h3>
      <img src="${FANDOM}/Attack.gif/revision/latest/scale-to-width-down/185" width="185" height="104">
      <h2><span class="mw-headline">Artwork</span></h2>
      <img src="${FANDOM}/Pyro.png/revision/latest/scale-to-width-down/20" width="20" height="20">
      <video data-src="${FANDOM}/Trailer.mp4/revision/latest?cb=3" width="270" height="152"></video>
      <div class="tabber wds-tabber">
        <div class="wds-tabs__wrapper"><ul class="wds-tabs">
          <li class="wds-tabs__tab"><div class="wds-tabs__tab-label"><a href="#">Outfits</a></div></li>
          <li class="wds-tabs__tab"><div class="wds-tabs__tab-label"><a href="#">Cutscenes</a></div></li>
        </ul></div>
        <div class="wds-tab__content"><img src="${FANDOM}/Rapi_FB.png/revision/latest/scale-to-width-down/85" width="185" height="185" alt="Default"></div>
        <div class="wds-tab__content"><img src="${FANDOM}/Scene.png/revision/latest/scale-to-width-down/185" width="185" height="185"></div>
      </div>
      <h2><span class="mw-headline">Wallpapers</span></h2>
      <video data-src="${FANDOM}/Wallpaper.mp4/revision/latest?cb=2" width="270" height="152"></video>
      <h2><span class="mw-headline">Navigation</span></h2>
      <img src="${FANDOM}/Nav.png/revision/latest/scale-to-width-down/185" width="185" height="185">`
    const sections = readWikiGallery(html, 'x.fandom.com')
    // Battle animations, cutscenes and a clip among the art are left out.
    expect(sections.map((s) => [s.title, s.items.length])).toEqual([
      ['Animations · Character Screen Animations', 1], ['Artwork · Outfits', 1], ['Wallpapers', 1],
    ])
    expect(sections[0].items[0]).toEqual({
      url: `${FANDOM}/Idle.gif/revision/latest?cb=1`,
      thumb: `${FANDOM}/Idle.gif/revision/latest/scale-to-width-down/185?cb=1`,
      caption: 'Idle 1',
    })
    expect(sections[1].items[0].caption).toBe('Default')
    expect(sections[2].items[0]).toMatchObject({ url: `${FANDOM}/Wallpaper.mp4/revision/latest?cb=2`, video: true })
  })

  it('tells art sections from the rest', () => {
    expect(['Skins', 'Artwork · Promotions', 'In-Game Assets · Eidolons', 'Animations · Character Screen GIFs'].every(isArtSection)).toBe(true)
    expect(['Animations', 'Talent GIFs', 'Videos', 'Screenshots · Expressions', 'Artwork · Quest Stills', 'Stickers', 'Preview Details'].some(isArtSection)).toBe(false)
  })

  it('reads a wiki.gg gallery, its clips and full-size files', () => {
    const html = `
      <h2><span class="mw-headline">Sprites</span></h2>
      <ul class="gallery"><li class="gallerybox">
        <video poster="/images/thumb/Amiya.webm/356px--Amiya.webm.jpg?42" class="mw-tmh-inline"><source src="/images/Amiya.webm?42" type="video/webm"></video>
        <div class="gallerytext">Base sprite</div>
      </li></ul>
      <h2><span class="mw-headline">Skins</span></h2>
      <img alt="Amiya Skin 1.png" src="/images/thumb/Amiya_Skin_1.png/512px-Amiya_Skin_1.png?9" width="512" height="512">`
    const [sprites, skins] = readWikiGallery(html, 'arknights.wiki.gg')
    expect(sprites.items[0]).toEqual({ url: 'https://arknights.wiki.gg/images/Amiya.webm?42', thumb: 'https://arknights.wiki.gg/images/thumb/Amiya.webm/356px--Amiya.webm.jpg?42', caption: 'Base sprite', video: true })
    expect(skins.items[0]).toEqual({ url: 'https://arknights.wiki.gg/images/Amiya_Skin_1.png?9', thumb: 'https://arknights.wiki.gg/images/thumb/Amiya_Skin_1.png/512px-Amiya_Skin_1.png?9', caption: undefined })
  })

  it('turns thumbnails into full-size files', () => {
    expect(fullSize(`${FANDOM}/A.png/revision/latest/scale-to-width-down/185?cb=1`)).toBe(`${FANDOM}/A.png/revision/latest?cb=1`)
    expect(fullSize('https://endfield.wiki.gg/images/thumb/P.png/768px-P.png?8')).toBe('https://endfield.wiki.gg/images/P.png?8')
  })

  it('tries each game\'s gallery page, and the form\'s for a version', () => {
    expect(galleryTitles('genshin', 'Furina')).toEqual(['Furina/Gallery', 'Furina/Media'])
    expect(galleryTitles('hsr', 'Kafka')[0]).toBe('Kafka/Media')
    expect(galleryTitles('arknights', 'Amiya (Guard)')).toEqual(['Amiya (Guard)/Gallery', 'Amiya (Guard)/Media', 'Amiya/Guard/Gallery', 'Amiya/Gallery'])
  })

  it('has a gallery for characters of games with a source', () => {
    expect(hasGallery({ preset: 'nikke' }, 'character')).toBe(true)
    expect(hasGallery({ preset: 'makedrama' }, 'character')).toBe(true)
    expect(hasGallery({ preset: 'genshin' }, 'weapon')).toBe(false)
    expect(hasGallery({ preset: undefined }, 'character')).toBe(false)
  })
})

describe('Make Drama gallery', () => {
  it('collects one character\'s portrait, outfits, cut-in and items', () => {
    const groups = {
      char: ['Icon_CH0001', 'Icon_CH0010', 'Icon_Boss_Manageress'],
      skin: ['Thumbnail_AF_CH0003', 'Thumbnail_DS_CH0003', 'Thumbnail_AF_CH0031'],
      cutin: ['Cut_CH0003', 'CUT_NP0104'],
      item: ['Icon_Character_Piece_CH0003'],
    }
    const sections = readMadGallery(groups, 'CH0003')
    expect(sections.map((s) => [s.title, s.items.length])).toEqual([['Outfits', 2], ['Cut-in', 1], ['Items', 1]])
    expect(sections[0].items[0]).toEqual({ url: 'https://mad.altterisk.cc/icons/skin/Thumbnail_AF_CH0003.webp' })
  })
})
