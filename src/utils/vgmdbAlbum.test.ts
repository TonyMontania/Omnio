// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { asVgmdbAlbum, parseVgmdbDate, splitNames, vgmdbToPatch, type VgmdbAlbum } from './vgmdbAlbum'

// A trimmed album page with the same markup vgmdb.net uses.
const PAGE = `
<h1><span class="albumtitle" lang="en" style="display:inline">Sky Garden Original Soundtrack</span><span class="albumtitle" lang="ja" style="display:none"><em> / </em>スカイガーデン オリジナル・サウンドトラック</span><span class="albumtitle" lang="ja-Latn" style="display:none"><em> / </em>Sky Garden Original Soundtrack</span></h1>
<div id="coverart" style="background-image: url('https://medium-media.vgm.io/albums/12/345/345-1.jpg')"></div>
<table id="album_infobit_large">
<tr><td><span class="label"><b>Catalog Number</b></span></td><td>SGOS-0001~2</td></tr>
<tr><td><span class="label"><b>Release Date</b></span></td><td><a>Sep 04, 2025</a></td></tr>
<tr><td><span class="label"><b>Classification</b></span></td><td>Original Soundtrack</td></tr>
<tr><td><span class="label"><b>Label</b></span></td><td>Garden Records / Sky Music</td></tr>
</table>
<div id="collapse_credits"><table id="album_infobit_large"><tbody>
<tr class="maincred"><td><span class="label"><b><span class="artistname" lang="en" style="display:inline">Composer</span><span class="artistname" lang="ja" style="display:none">作曲</span></b></span></td><td><a><span class="artistname" lang="en" style="display:inline">Ana Ruiz</span><span style="display:none"><em> / </em></span><span class="artistname" lang="ja" style="display:none">アナ・ルイス</span></a>, Ken Mori</td></tr>
<tr class="maincred"><td><span class="label"><b><span class="artistname" lang="en" style="display:inline">Producer</span></b></span></td><td>Lia Chen</td></tr>
</tbody></table></div>
<div id="notes">Limited edition.<br /><br />M02 Arranged by Mia Sato<br />Disc 2<br />M01: Vocals: Yui</div>
<ul id="tlnav"><li><a rel="tl2">Japanese</a></li><li><a rel="tl1">English</a></li></ul>
<div id="tracklist"><span class="tl" id="tl2"><b>Disc 1</b><table class="role"><tr class="rolebit"><td>01</td><td>オープニング</td><td><span class="time">1:29</span></td></tr></table></span><span class="tl" id="tl1" style="display:none">
<span style="font-size:8pt"><b>Disc 1</b></span>
<table class="role">
<tr class="rolebit"><td><span class="label">01</span></td><td colspan="2"> Opening </td><td><span class="time">1:29</span></td></tr>
<tr class="rolebit"><td><span class="label">02</span></td><td colspan="2">Town</td><td><span class="time">2:05</span></td></tr>
</table>
<span><b>Disc length</b></span>
<span style="font-size:8pt"><b>Disc 2</b></span>
<table class="role">
<tr class="rolebit"><td><span class="label">01</span></td><td colspan="2">Ending</td><td><span class="time">4:10</span></td></tr>
</table>
</span></div>`

function readPage(): VgmdbAlbum {
  document.body.innerHTML = PAGE
  const script = readFileSync('src-tauri/src/handlers/vgmdb_picker.js', 'utf8')
  new Function(script)()
  const read = (window as unknown as { __omnioReadVgmdbAlbum: (d: Document, h: string) => unknown }).__omnioReadVgmdbAlbum
  const album = asVgmdbAlbum(read(document, 'https://vgmdb.net/album/345'))
  if (!album) throw new Error('no album')
  return album
}

describe('VGMdb album page', () => {
  it('reads the title, release table, credits, discs and cover', () => {
    const album = readPage()
    expect(album.id).toBe('345')
    expect(album.titles).toEqual({ en: 'Sky Garden Original Soundtrack', ja: 'スカイガーデン オリジナル・サウンドトラック', 'ja-Latn': 'Sky Garden Original Soundtrack' })
    expect(album.info['Catalog Number']).toBe('SGOS-0001~2')
    expect(album.credits).toEqual([{ role: 'Composer', names: 'Ana Ruiz, Ken Mori' }, { role: 'Producer', names: 'Lia Chen' }])
    expect(album.discs.map((d) => [d.name, d.tracks.length])).toEqual([['Disc 1', 2], ['Disc 2', 1]])
    expect(album.discs[0].tracks[0]).toEqual({ number: '01', title: 'Opening', time: '1:29' })
    expect(album.cover).toBe('https://media.vgm.io/albums/12/345/345-1.jpg')
  })

  it('becomes the fields of a Music item', () => {
    let n = 0
    const { patch, coverUrl } = vgmdbToPatch(readPage(), () => `t${++n}`)
    expect(patch).toMatchObject({
      title: 'Sky Garden Original Soundtrack',
      artist: 'Ana Ruiz, Ken Mori',
      alternativeTitles: ['スカイガーデン オリジナル・サウンドトラック'],
      releaseYear: '2025',
      releaseDate: '2025-09-04',
      musicType: 'ost',
      musicSource: 'soundtrack',
      label: 'Garden Records',
      producers: ['Lia Chen'],
      discCount: '2',
      hasTracks: true,
    })
    expect(patch.tracks).toEqual([
      { id: 't1', number: '1', name: 'Opening', duration: '1:29', disc: '1' },
      { id: 't2', number: '2', name: 'Town', duration: '2:05', disc: '1', credits: 'Arranger: Mia Sato' },
      { id: 't3', number: '1', name: 'Ending', artist: 'Yui', duration: '4:10', disc: '2', credits: 'Vocals: Yui' },
    ])
    expect(coverUrl).toBe('https://media.vgm.io/albums/12/345/345-1.jpg')
  })

  it('gives each track the credits written in the notes', () => {
    const album = readPage()
    expect(album.notes).toBe('Limited edition.\n\nM02 Arranged by Mia Sato\nDisc 2\nM01: Vocals: Yui')
    const tracks = vgmdbToPatch(album, () => 'id').patch.tracks ?? []
    expect(tracks.map((tr) => [tr.disc, tr.number, tr.artist, tr.credits])).toEqual([
      ['1', '1', undefined, undefined],
      ['1', '2', undefined, 'Arranger: Mia Sato'],
      ['2', '1', 'Yui', 'Vocals: Yui'],
    ])
  })
})

describe('VGMdb values', () => {
  it('reads dates at the precision the page gives', () => {
    expect(parseVgmdbDate('Sep 04, 2025')).toEqual({ year: '2025', date: '2025-09-04' })
    expect(parseVgmdbDate('Jun 2017')).toEqual({ year: '2017' })
    expect(parseVgmdbDate('')).toEqual({})
  })

  it('splits credit names', () => {
    expect(splitNames('Team Cherry / IndieBox')).toEqual(['Team Cherry', 'IndieBox'])
    expect(splitNames('A (as Alt), B、C')).toEqual(['A', 'B', 'C'])
  })

  it('refuses anything that is not an album', () => {
    expect(asVgmdbAlbum(null)).toBeNull()
    expect(asVgmdbAlbum({ titles: {} })).toBeNull()
  })

  it('only keeps covers from VGMdb image servers', () => {
    const album = { id: '1', url: '', titles: { en: 'X' }, info: {}, credits: [], discs: [], cover: 'https://evil.example/x.jpg' }
    expect(vgmdbToPatch(album).coverUrl).toBeUndefined()
  })
})
