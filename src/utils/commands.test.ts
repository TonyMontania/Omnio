import { describe, expect, it } from 'vitest'
import { matchCommands } from './commands'

const labels = (q: string, state = {}) => matchCommands(q, state).map((a) => a.label)

describe('palette commands', () => {
  it('finds commands by any of their words', () => {
    expect(labels('steam')).toEqual(['Import from Steam profile', 'Import from Installed games (Steam / GOG / Epic)'])
    expect(labels('import goodreads')).toEqual(['Import from Goodreads or StoryGraph'])
    expect(labels('go calendar')).toEqual(['Go to Release calendar'])
  })

  it('offers the opposite of each setting', () => {
    expect(matchCommands('spoilers', {})).toEqual([{ kind: 'toggle', setting: 'hideSpoilers', on: true, label: 'Turn on: Hide spoilers' }])
    expect(labels('spoilers', { hideSpoilers: true })).toEqual(['Turn off: Hide spoilers'])
  })

  it('leaves out views that are turned off', () => {
    expect(labels('gacha', { gachaEnabled: false })).toEqual([])
    expect(labels('').length).toBeGreaterThan(40)
  })
})
