import { describe, expect, it } from 'vitest'
import changelogEn from '../../CHANGELOG.md?raw'
import changelogEs from '../../CHANGELOG.es.md?raw'
import changelogFr from '../../CHANGELOG.fr.md?raw'
import changelogPt from '../../CHANGELOG.pt.md?raw'
import pkg from '../../package.json'
import { parseReleaseNotes } from './ReleaseNotes'

describe('release notes', () => {
  it('has notes for the current version in every language', () => {
    const en = parseReleaseNotes(changelogEn, pkg.version)
    expect(en.length).toBeGreaterThan(0)
    for (const source of [changelogEs, changelogPt, changelogFr]) {
      expect(parseReleaseNotes(source, pkg.version).map((s) => s.items.length)).toEqual(en.map((s) => s.items.length))
    }
  })

  it('reads headings, items and nested items of one version only', () => {
    const md = [
      '## v1.2.0 — 2026-01-01', '', '### Added', '', '- **One.** First.', '  - nested a', '- Two', '',
      '### Fixed', '', '- Three', '', '## v1.1.0 — 2025-12-01', '', '### Added', '', '- Older',
    ].join('\n')
    expect(parseReleaseNotes(md, '1.2.0')).toEqual([
      { heading: 'Added', items: [{ text: '**One.** First.', children: ['nested a'] }, { text: 'Two', children: [] }] },
      { heading: 'Fixed', items: [{ text: 'Three', children: [] }] },
    ])
    expect(parseReleaseNotes(md, '1.2')).toEqual([])
    expect(parseReleaseNotes(md, '9.9.9')).toEqual([])
  })

  it('groups items under subheadings and skips the intro and empty headings', () => {
    const md = [
      '## v2.0.0 — 2026-02-01', '', 'An intro paragraph.', '', '### Highlights', '', '- **Big.** Thing.', '',
      '### Added', '', '#### Games', '', '- One', '', '#### Music', '', '- Two', '- Three',
    ].join('\n')
    expect(parseReleaseNotes(md, '2.0.0')).toEqual([
      { heading: 'Highlights', items: [{ text: '**Big.** Thing.', children: [] }] },
      { heading: 'Added · Games', items: [{ text: 'One', children: [] }] },
      { heading: 'Added · Music', items: [{ text: 'Two', children: [] }, { text: 'Three', children: [] }] },
    ])
  })
})
