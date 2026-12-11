import { describe, expect, it } from 'vitest'
import { pickAlbum } from './acoustid'

const group = (id: string, title: string, extra: Record<string, unknown> = {}) => ({
  id, title, type: 'Album', artists: [{ name: 'Radiohead' }], releases: [{ date: { year: 1999 } }, { date: { year: 1997 } }], ...extra,
})
const answer = (...groups: object[]) => ({ results: [{ score: 0.95, recordings: [{ releasegroups: groups }] }] })

describe('pickAlbum', () => {
  it('picks the album most songs belong to, studio albums first', () => {
    const best = group('ok', 'OK Computer')
    const hits = group('best', 'The Best Of', { secondarytypes: ['Compilation'] })
    const live = group('live', 'Live in Paris', { secondarytypes: ['Live'] })
    expect(pickAlbum([answer(best, hits), answer(best, live), answer(hits)])).toEqual({
      mbid: 'ok', title: 'OK Computer', artist: 'Radiohead', year: '1997', agreement: 2 / 3,
    })
  })

  it('joins credited artists and copes with no answers', () => {
    const duet = group('d', 'Duets', { artists: [{ name: 'A', joinphrase: ' & ' }, { name: 'B' }], releases: [] })
    expect(pickAlbum([answer(duet)])).toMatchObject({ artist: 'A & B', year: undefined, agreement: 1 })
    expect(pickAlbum([{ results: [] }])).toBeNull()
  })
})
