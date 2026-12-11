import { describe, expect, it } from 'vitest'
import { albumPatch, artworkAt, labelOf } from './itunes'

describe('itunes', () => {
  it('asks for the artwork at full size', () => {
    expect(artworkAt('https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/07/x.png/100x100bb.jpg', 3000))
      .toBe('https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/07/x.png/3000x3000bb.jpg')
  })

  it('takes the label from the copyright line', () => {
    expect(labelOf('℗ 1997 XL Recordings Ltd')).toBe('XL Recordings Ltd')
    expect(labelOf('℗ 2016 Sony Music Entertainment España, S.L.')).toBe('Sony Music Entertainment España, S.L.')
    expect(labelOf('This Compilation ℗ 2004 Rhino')).toBe('This Compilation ℗ 2004 Rhino')
    expect(labelOf(undefined)).toBeUndefined()
  })

  it('fills the album fields', () => {
    expect(albumPatch({ collectionId: 1, collectionName: 'OK Computer', artistName: 'Radiohead', releaseDate: '1997-05-21T07:00:00Z', primaryGenreName: 'Alternative', copyright: '℗ 1997 XL Recordings Ltd' }))
      .toEqual({ title: 'OK Computer', artist: 'Radiohead', releaseYear: '1997', label: 'XL Recordings Ltd', genres: ['Alternative'] })
  })
})
