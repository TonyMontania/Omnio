// The system tray icon and the system-wide Quick add shortcut
// (handlers/desktop.rs). Only the desktop app has them.

import { isTauriHost } from '../utils/ipc-shim'

export const hasDesktopShell = () => isTauriHost() && !/Android/i.test(navigator.userAgent)

/** The event Rust sends when the tray menu or the shortcut asks for Quick add. */
export const QUICK_ADD_EVENT = 'omnio-quick-add'

type KeyPress = Pick<KeyboardEvent, 'code' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>

/**
 * A key press as a system-wide shortcut ("Ctrl+Alt+A"). Keys go by their
 * place on the keyboard, so the layout doesn't matter. Null while only
 * modifiers are down; 'needs-modifier' when it lacks Ctrl, Alt or Win,
 * which would take the key away from every other app.
 */
export function acceleratorFromKey(e: KeyPress): string | null | 'needs-modifier' {
  const key = /^Key([A-Z])$/.exec(e.code)?.[1]
    ?? /^Digit(\d)$/.exec(e.code)?.[1]
    ?? (/^F([1-9]|1\d|2[0-4])$/.test(e.code) ? e.code : undefined)
    ?? (e.code === 'Space' ? 'Space' : undefined)
  if (!key) return null
  if (!e.ctrlKey && !e.altKey && !e.metaKey) return 'needs-modifier'
  const mods = [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Super'].filter(Boolean)
  return [...mods, key].join('+')
}

/** How a shortcut reads on screen: Windows calls Super "Win". */
export const showAccelerator = (acc: string) => acc.replace(/\bSuper\b/, 'Win')
