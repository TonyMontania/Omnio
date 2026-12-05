// The sections of the Settings page, in order, grouped in the side list.

import { tk } from '../i18n'
import { ArchiveIcon, GearIcon, GridIcon, KeyboardIcon, LinkIcon, ListIcon, PaletteIcon, PencilIcon, StackIcon, SyncIcon, WrenchIcon } from '../icons'

export type SettingsTab = 'appearance' | 'behavior' | 'libraries' | 'fields' | 'cards' | 'customFields' | 'shortcuts' | 'data' | 'sync' | 'integrations' | 'maintenance'

export const SETTINGS_SECTIONS: { id: SettingsTab; label: string; group: string; icon: React.ReactNode }[] = [
  { id: 'appearance', label: tk('Appearance'), group: tk('Look & feel'), icon: <PaletteIcon /> },
  { id: 'behavior', label: tk('Behavior'), group: tk('Look & feel'), icon: <GearIcon /> },
  { id: 'libraries', label: tk('Enabled libraries'), group: tk('Libraries'), icon: <StackIcon /> },
  { id: 'fields', label: tk('Library fields'), group: tk('Libraries'), icon: <ListIcon /> },
  { id: 'cards', label: tk('Card fields'), group: tk('Libraries'), icon: <GridIcon /> },
  { id: 'customFields', label: tk('Custom fields'), group: tk('Libraries'), icon: <PencilIcon /> },
  { id: 'shortcuts', label: tk('Keyboard shortcuts'), group: tk('Libraries'), icon: <KeyboardIcon /> },
  { id: 'data', label: tk('Backup, import & export'), group: tk('Data'), icon: <ArchiveIcon /> },
  { id: 'sync', label: tk('Sync'), group: tk('Data'), icon: <SyncIcon /> },
  { id: 'integrations', label: tk('Integrations & network'), group: tk('Data'), icon: <LinkIcon /> },
  { id: 'maintenance', label: tk('Maintenance & about'), group: tk('Data'), icon: <WrenchIcon /> },
]
