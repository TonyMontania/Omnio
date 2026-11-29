import type { ReactNode } from 'react'
import { CATEGORIES } from '../categories'
import { plural, t } from '../i18n'
import { ArcadeIcon, GachaIcon, CalendarIcon, CategoryIcon, ChevronIcon, DiceIcon, InsightsIcon, MusicNoteIcon, SettingsIcon } from '../icons'
import type { PluginDef } from '../plugins/registry'
import type { Item } from '../types'
import type { CategoryId } from '../types/items'

interface Props {
  items: Item[]
  enabledCategories?: string[]
  arcadeEnabled?: boolean
  gachaEnabled?: boolean
  visiblePlugins: PluginDef[]
  pluginCounts: Record<string, number>
  onOpenLibrary: (id: CategoryId) => void
  onOpenPlugin: (slug: string) => void
  onOpenArcade: () => void
  onOpenGacha: () => void
  onOpenCalendar: () => void
  onOpenPlaylists: () => void
  onOpenStats: () => void
  onOpenRandomizer: () => void
  onOpenSettings: () => void
}

// The phone's Libraries tab: what the desktop sidebar lists, as a screen
// of library tiles and a list of the other sections.
export default function MobileLibrariesView(p: Props) {
  const libraries = CATEGORIES.filter((c) => !p.enabledCategories || p.enabledCategories.includes(c.id))
  const count = (id: string) => p.items.filter((i) => i.categoryId === id).length

  const tile = (key: string, icon: ReactNode, label: string, n: number, onClick: () => void) => (
    <button key={key} type="button" className="mlib-tile" onClick={onClick}>
      <span className="mlib-tile-icon">{icon}</span>
      <span className="mlib-tile-label">{label}</span>
      <span className="mlib-tile-count">{plural(n, '{n} item', '{n} items')}</span>
    </button>
  )
  const row = (key: string, icon: ReactNode, label: string, onClick: () => void) => (
    <button key={key} type="button" className="mlib-row" onClick={onClick}>
      <span className="mlib-row-icon">{icon}</span>
      <span>{label}</span>
      <span className="mlib-row-chevron"><ChevronIcon open={false} /></span>
    </button>
  )

  return (
    <div className="mlib">
      <div className="mlib-grid">
        {libraries.map((c) => tile(c.id, <CategoryIcon id={c.id} />, c.label, count(c.id), () => p.onOpenLibrary(c.id)))}
        {p.visiblePlugins.map((pl) => {
          const Icon = pl.icon
          return tile(pl.slug, <Icon />, pl.label, p.pluginCounts[pl.slug] ?? 0, () => p.onOpenPlugin(pl.slug))
        })}
      </div>
      <div className="mlib-list">
        {p.arcadeEnabled !== false && row('arcade', <ArcadeIcon />, t('Arcade'), p.onOpenArcade)}
        {p.gachaEnabled !== false && row('gacha', <GachaIcon />, t('Gacha'), p.onOpenGacha)}
        {row('calendar', <CalendarIcon />, t('Calendar'), p.onOpenCalendar)}
        {row('playlists', <MusicNoteIcon />, t('Playlists'), p.onOpenPlaylists)}
        {row('stats', <InsightsIcon />, t('Stats'), p.onOpenStats)}
        {row('random', <DiceIcon />, t('Random'), p.onOpenRandomizer)}
        {row('settings', <SettingsIcon />, t('Settings'), p.onOpenSettings)}
      </div>
    </div>
  )
}
