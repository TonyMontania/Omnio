import { expect, it } from 'vitest'
import { fromListenBrainz } from './listenBrainz'

it('turns ListenBrainz releases into top albums with covers', () => {
  expect(fromListenBrainz([
    { artist_name: 'Pretty Lights', release_name: 'Filling Up the City Skies', listen_count: 1699, caa_release_mbid: 'dda0', caa_id: 23 },
    { artist_name: 'Nameless' },
  ])).toEqual([{
    name: 'Filling Up the City Skies', playcount: '1699', artist: { name: 'Pretty Lights' },
    image: [{ size: 'large', '#text': 'https://coverartarchive.org/release/dda0/23-250.jpg' }],
  }])
})
