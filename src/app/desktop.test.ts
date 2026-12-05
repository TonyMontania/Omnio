import { describe, expect, it } from 'vitest'
import { acceleratorFromKey, showAccelerator } from './desktop'

const press = (code: string, mods: Partial<{ ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }> = {}) =>
  ({ code, ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...mods })

describe('acceleratorFromKey', () => {
  it('builds a shortcut from the key position and modifiers', () => {
    expect(acceleratorFromKey(press('KeyA', { ctrlKey: true, altKey: true }))).toBe('Ctrl+Alt+A')
    expect(acceleratorFromKey(press('Space', { ctrlKey: true, shiftKey: true }))).toBe('Ctrl+Shift+Space')
    expect(acceleratorFromKey(press('Digit7', { metaKey: true }))).toBe('Super+7')
    expect(acceleratorFromKey(press('F9', { altKey: true }))).toBe('Alt+F9')
  })

  it('waits while only modifiers are down and refuses keys without Ctrl, Alt or Win', () => {
    expect(acceleratorFromKey(press('ControlLeft', { ctrlKey: true }))).toBeNull()
    expect(acceleratorFromKey(press('KeyA', { shiftKey: true }))).toBe('needs-modifier')
    expect(acceleratorFromKey(press('F5'))).toBe('needs-modifier')
  })

  it('shows Super as Win', () => {
    expect(showAccelerator('Super+Shift+A')).toBe('Win+Shift+A')
  })
})
