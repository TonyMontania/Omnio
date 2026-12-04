import { describe, expect, it } from 'vitest'
import { foundShows, type SetlistFmShow } from './setlistfm'

const SHOW: SetlistFmShow = {
  id: '63de4613',
  url: 'https://www.setlist.fm/setlist/radiohead/2017/x.html',
  eventDate: '10-07-2017',
  venue: { name: 'Mediolanum Forum', city: { name: 'Assago', country: { name: 'Italy' } } },
  tour: { name: 'A Moon Shaped Pool' },
  sets: {
    set: [
      { song: [{ name: 'Intro', tape: true }, { name: 'Daydreaming' }, { name: 'Desert Island Disk' }] },
      { encore: 1, song: [{ name: 'Nude' }, { name: 'Wish You Were Here', cover: { name: 'Pink Floyd' } }] },
      { encore: 2, song: [{ name: 'Karma Police' }] },
    ],
  },
}

describe('setlist.fm shows', () => {
  it('turns a show into the concert log fields', () => {
    expect(foundShows([SHOW], 'Bis')).toEqual([{
      id: '63de4613',
      url: SHOW.url,
      date: '2017-07-10',
      venue: 'Mediolanum Forum',
      city: 'Assago, Italy',
      tour: 'A Moon Shaped Pool',
      songs: 5,
      setlist: 'Daydreaming\nDesert Island Disk\n— Bis —\nNude\nWish You Were Here (Pink Floyd cover)\n— Bis 2 —\nKarma Police',
    }])
  })

  it('keeps a show with no songs listed yet', () => {
    expect(foundShows([{ eventDate: '01-02-2026', venue: { name: 'Club' } }])[0]).toMatchObject({ songs: 0, setlist: undefined, venue: 'Club' })
  })
})
