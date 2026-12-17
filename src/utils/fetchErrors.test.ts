import { describe, expect, it } from 'vitest'
import { classifyFetchError, explainFetchError } from './fetchErrors'

describe('fetchErrors', () => {
  it('reads the backend texts', () => {
    expect(classifyFetchError('HTTP 401 Unauthorized (api.igdb.com): invalid client')).toBe('key')
    expect(classifyFetchError('HTTP 403 Forbidden (www.steamgriddb.com): Invalid API key')).toBe('key')
    expect(classifyFetchError('HTTP 403 Forbidden (vgmdb.net)')).toBe('blocked')
    expect(classifyFetchError('HTTP 404 Not Found (api.mangadex.org)')).toBe('not-found')
    expect(classifyFetchError('HTTP 429 Too Many Requests (api.jikan.moe)')).toBe('rate-limit')
    expect(classifyFetchError('HTTP 503 Service Unavailable (kitsu.io)')).toBe('server')
    expect(classifyFetchError('Timed out waiting for graphql.anilist.co')).toBe('timeout')
    expect(classifyFetchError("Couldn't connect to api.themoviedb.org: dns error")).toBe('offline')
    expect(classifyFetchError('bad JSON: expected value at line 1 column 1')).toBe('unexpected')
    expect(classifyFetchError('Missing API key or search term')).toBe('needs-key')
    expect(classifyFetchError('no-steam')).toBe('no-steam')
    expect(classifyFetchError('something odd')).toBe('other')
  })

  it('gives three lines and keeps the original as the detail', () => {
    const e = explainFetchError(new Error('HTTP 429 Too Many Requests (kitsu.io)'), 'Kitsu')
    expect(e.kind).toBe('rate-limit')
    expect(e.title).toContain('Kitsu')
    expect(e.why).not.toBe('')
    expect(e.fix).not.toBe('')
    expect(e.detail).toBe('HTTP 429 Too Many Requests (kitsu.io)')
  })
})
