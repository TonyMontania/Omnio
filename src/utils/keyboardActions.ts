import { t } from '../i18n'

export interface KeyboardActionDef {
  id: string
  label: string
  description: string
  defaultCombo: string
}

export const KEYBOARD_ACTIONS: KeyboardActionDef[] = [
  { id: 'focus-search',      label: t('Focus library search'),  description: t('Jump to the search box at the top of the current library.'), defaultCombo: 'Ctrl+F' },
  { id: 'open-global-search',label: t('Open global search'),    description: t('Global title lookup across every library.'),                 defaultCombo: 'Ctrl+K' },
  { id: 'undo',              label: t('Undo'),                  description: t('Undo the last data change.'),                                 defaultCombo: 'Ctrl+Z' },
  { id: 'redo',              label: t('Redo'),                  description: t('Redo an undone change.'),                                     defaultCombo: 'Ctrl+Shift+Z' },
  { id: 'redo-alt',          label: t('Redo (alt)'),            description: t('Alternate binding for redo.'),                                defaultCombo: 'Ctrl+Y' },
  { id: 'refresh',           label: t('Refresh from disk'),     description: t('Reload the library from disk without applying settings.'),    defaultCombo: 'F5' },
  { id: 'shortcuts',         label: t('Show shortcuts'),        description: t('Open the keyboard-shortcuts cheat sheet.'),                   defaultCombo: '?' },
  { id: 'home',              label: t('Go to Home'),            description: t('Jump to the Home dashboard.'),                                defaultCombo: 'Ctrl+H' },
  { id: 'lock',              label: t('Lock Omnio'),            description: t('Locks Omnio right away when you have a PIN set.'),            defaultCombo: 'Ctrl+L' },
  { id: 'custom-css',        label: t('Turn custom CSS on or off'), description: t('Handy when a rule of yours hides something you need.'), defaultCombo: 'Ctrl+Shift+U' },
]

export function formatCombo(e: KeyboardEvent): string {
  const parts: string[] = []
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl')
  if (e.altKey) parts.push('Alt')
  if (e.shiftKey) parts.push('Shift')
  const k = e.key
  const named = k.length === 1 ? k.toUpperCase() : k
  if (named === 'Control' || named === 'Meta' || named === 'Alt' || named === 'Shift') return ''
  parts.push(named)
  return parts.join('+')
}

export function matchAction(e: KeyboardEvent, overrides?: Record<string, string>): string | null {
  const combo = formatCombo(e)
  if (!combo) return null
  for (const action of KEYBOARD_ACTIONS) {
    const bound = overrides?.[action.id] !== undefined ? overrides[action.id] : action.defaultCombo
    if (bound && bound === combo) return action.id
  }
  return null
}
