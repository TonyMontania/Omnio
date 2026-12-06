import { describe, expect, it } from 'vitest'
import { parseAnimeThemes } from './animeThemes'

const response = {
  anime: [{
    name: 'Frieren', slug: 'sousou_no_frieren',
    animethemes: [
      { id: 2, type: 'ED', sequence: 1, slug: 'ED1', song: { title: 'Anytime Anywhere', artists: [{ name: 'milet' }] },
        animethemeentries: [{ episodes: '1-27', videos: [{ basename: 'Frieren-ED1.webm', resolution: 1080 }] }] },
      { id: 1, type: 'OP', sequence: 1, slug: 'OP1', song: { title: 'Yuusha', artists: [{ name: 'YOASOBI', artistsong: { as: null } }] },
        animethemeentries: [{ episodes: '1-16', spoiler: false, nsfw: false, videos: [
          { link: 'https://v.animethemes.moe/a-lyrics.webm', resolution: 1080, lyrics: true },
          { link: 'https://v.animethemes.moe/a-720.webm', resolution: 720, overlap: 'None' },
        ] }] },
      { id: 3, type: 'IN', slug: 'IN1' },
    ],
  }],
}

describe('parseAnimeThemes', () => {
  it('reads openings before endings and skips other kinds', () => {
    const r = parseAnimeThemes(response)!
    expect(r.slug).toBe('sousou_no_frieren')
    expect(r.themes.map((th) => th.slug)).toEqual(['OP1', 'ED1'])
    expect(r.themes[0].artists).toEqual(['YOASOBI'])
    expect(r.themes[0].entries[0].episodes).toBe('1-16')
  })

  it('prefers a clean video over a lyrics cut and builds links from basenames', () => {
    const r = parseAnimeThemes(response)!
    expect(r.themes[0].entries[0].video?.url).toBe('https://v.animethemes.moe/a-720.webm')
    expect(r.themes[1].entries[0].video?.url).toBe('https://v.animethemes.moe/Frieren-ED1.webm')
  })

  it('returns null when nothing matched', () => {
    expect(parseAnimeThemes({ anime: [] })).toBeNull()
    expect(parseAnimeThemes(null)).toBeNull()
  })
})
