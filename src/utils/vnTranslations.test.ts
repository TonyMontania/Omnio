import { describe, expect, it } from 'vitest'
import { originalLanguage, translationsFrom, type VndbRelease } from './vnTranslations'

const rel = (id: string, released: string, langs: [string, boolean?][], extra: Partial<VndbRelease> = {}): VndbRelease => ({
  id, title: id, released, official: true, languages: langs.map(([lang, mtl]) => ({ lang, mtl, main: false })), vns: [{ id: 'v1', rtype: 'complete' }], ...extra,
})

describe('VN translations', () => {
  const releases = [
    rel('r1', '2010-01-01', [['ja']], { languages: [{ lang: 'ja', main: true }] }),
    rel('r2', '2012-05-01', [['en']], { official: false, patch: true, vns: [{ id: 'v1', rtype: 'partial' }] }),
    rel('r3', '2015-03-01', [['en']], { official: false, patch: true }),
    rel('r4', '2016-01-01', [['es', true]], { official: false, patch: true }),
    rel('r5', '2099-01-01', [['en']]),
    rel('r6', '2011-01-01', [['zh-Hans']], { vns: [{ id: 'v1', rtype: 'trial' }] }),
    rel('r7', 'TBA', [['de']]),
  ]

  it('keeps the best release per language and skips the original', () => {
    expect(originalLanguage(releases)).toBe('ja')
    const out = translationsFrom(releases, 'v1', 'ja', '2026-01-01')
    expect(out.map((t) => [t.lang, t.status, !!t.partial, !!t.upcoming])).toEqual([
      ['en', 'fan', false, false],
      ['es', 'machine', false, false],
      ['de', 'official', false, true],
    ])
    expect(out[0].releaseId).toBe('r3')
  })

  it('prefers an official release once it is out', () => {
    const out = translationsFrom(releases, 'v1', 'ja', '2100-01-01')
    expect(out.find((t) => t.lang === 'en')).toMatchObject({ status: 'official', releaseId: 'r5' })
  })
})
