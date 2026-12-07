import { describe, it, expect } from 'vitest'
import { shikimoriToPatch, shikimoriPoster, type ShikimoriEntry } from './shikimori'

describe('shikimoriToPatch', () => {
  it('maps an anime', () => {
    const e: ShikimoriEntry = {
      id: '52991', name: 'Sousou no Frieren', russian: 'Провожающая в последний путь Фрирен', english: "Frieren: Beyond Journey's End", japanese: '葬送のフリーレン',
      synonyms: ['Frieren at the Funeral'], kind: 'tv', status: 'released', episodes: 28, duration: 24,
      airedOn: { date: '2023-09-29' }, releasedOn: { date: '2024-03-22' }, genres: [{ name: 'Shounen' }, { name: 'Fantasy' }], studios: [{ name: 'Madhouse' }],
      poster: { originalUrl: 'https://shikimori.io/uploads/poster/animes/52991/x.jpeg' },
    }
    expect(shikimoriToPatch(e, 'anime')).toMatchObject({
      title: "Frieren: Beyond Journey's End",
      alternativeTitles: ['Sousou no Frieren', '葬送のフリーレン', 'Провожающая в последний путь Фрирен', 'Frieren at the Funeral'],
      animeFormat: 'tv', airingStatus: 'finished', totalEpisodes: '28', episodeDuration: '24', studios: ['Madhouse'],
      airedFrom: '2023-09-29', airedTo: '2024-03-22', seasonYear: '2023', demographic: 'shonen', genres: ['Shounen', 'Fantasy'],
    })
    expect(shikimoriPoster(e)).toContain('52991')
  })

  it('maps a manga with its staff and magazine', () => {
    const e: ShikimoriEntry = {
      id: '2', name: 'Berserk', english: 'Berserk', kind: 'manga', status: 'ongoing', volumes: 0, chapters: 0,
      publishers: [{ name: 'Young Animal' }],
      personRoles: [{ rolesEn: ['Story & Art'], person: { name: 'Kentarou Miura' } }, { rolesEn: ['Art'], person: { name: 'Studio Gaga' } }],
      poster: { originalUrl: '/assets/globals/missing_original.jpg' },
    }
    const p = shikimoriToPatch(e, 'manga')
    expect(p).toMatchObject({ title: 'Berserk', pubStatus: 'publishing', authors: ['Kentarou Miura'], mangaArtists: ['Kentarou Miura', 'Studio Gaga'], magazine: 'Young Animal' })
    expect(p.alternativeTitles).toBeUndefined()
    expect(p.totalVolumes).toBeUndefined()
    expect(shikimoriPoster(e)).toBeUndefined()
  })
})
