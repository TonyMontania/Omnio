import { describe, expect, it } from 'vitest'
import { accentTooDark, customAccentVars } from './accent'

describe('custom accent', () => {
  it('derives the accent variables from one colour', () => {
    const vars = customAccentVars('#4FB4A5') as Record<string, string>
    expect(vars['--accent']).toBe('#4fb4a5')
    expect(vars['--accent-soft']).toBe('rgba(79, 180, 165, 0.14)')
    expect(vars['--accent-hover']).not.toBe('#4fb4a5')
  })

  it('ignores anything that is not a hex colour', () => {
    expect(customAccentVars('teal')).toEqual({})
    expect(customAccentVars(undefined)).toEqual({})
  })

  it('flags colours too dark for the dark button text', () => {
    expect(accentTooDark('#1b2a4a')).toBe(true)
    expect(accentTooDark('#c9a227')).toBe(false)
  })
})
