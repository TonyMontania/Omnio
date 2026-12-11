// Persistent left sidebar. Brand + Home + every enabled library + a
// utility footer (Search / Calendar / Random / Stats / Settings).

import type { Item, Collection } from './types'
import { CATEGORIES } from './categories'
import type { CategoryId } from './types/items'
import {
  CategoryIcon, HomeIcon, CalendarIcon, InsightsIcon, SettingsIcon, DiceIcon,
  MusicNoteIcon, GachaIcon, ArcadeIcon,
} from './icons'
import { useEffect } from 'react'
import { setLibraryDropHandler } from './utils/itemDrag'
import type { PluginDef } from './plugins/registry'
import { compareText, plural, t } from './i18n'
import type { ReactNode } from 'react'

export type SidebarView =
  | { kind: 'home' }
  | { kind: 'library'; categoryId: string }
  | { kind: 'arcade' }
  | { kind: 'gacha' }
  | { kind: 'plugin'; slug: string }
  | { kind: 'special'; id: 'calendar' | 'stats' | 'settings' | 'playlists' }

interface Props {
  items: Item[]
  collections: Collection[]
  enabledCategories?: string[]
  arcadeEnabled?: boolean
  arcadeCount?: number
  gachaEnabled?: boolean
  gachaCount?: number
  active: SidebarView
  collapsed: boolean
  onToggleCollapsed: () => void
  onOpenHome: () => void
  onOpenLibrary: (categoryId: CategoryId) => void
  onOpenCalendar: () => void
  onOpenStats: () => void
  onOpenSettings: () => void
  onOpenSearch: () => void
  onOpenQuickAdd?: () => void
  onOpenRandomizer?: () => void
  onOpenArcade: () => void
  onOpenGacha: () => void
  onOpenPlaylists?: () => void
  // Sprint H — a card was dropped onto a library entry. Consumer
  // moves the item to that library (rewrites categoryId).
  onDropItemOnLibrary?: (itemId: string, categoryId: string) => void
  pluginCounts?: Record<string, number>
  onOpenPlugin?: (slug: string) => void
  visiblePlugins?: PluginDef[]
}

function isActiveLibrary(active: SidebarView, id: string): boolean {
  return active.kind === 'library' && active.categoryId === id
}
function isActiveSpecial(active: SidebarView, id: 'calendar' | 'stats' | 'settings' | 'playlists'): boolean {
  return active.kind === 'special' && active.id === id
}

export default function Sidebar(props: Props) {
  const {
    items, enabledCategories, arcadeEnabled, arcadeCount, gachaEnabled, gachaCount, active, collapsed, onToggleCollapsed,
    onOpenHome, onOpenLibrary, onOpenCalendar, onOpenStats, onOpenSettings, onOpenSearch, onOpenQuickAdd, onOpenRandomizer, onOpenArcade, onOpenGacha,
    onOpenPlaylists,
    onDropItemOnLibrary,
    pluginCounts, onOpenPlugin, visiblePlugins,
  } = props
  const arcadeOn = arcadeEnabled !== false
  const gachaOn = gachaEnabled !== false

  // Title cards dragged onto a library move there (see utils/itemDrag).
  useEffect(() => {
    setLibraryDropHandler(onDropItemOnLibrary ?? null)
    return () => setLibraryDropHandler(null)
  }, [onDropItemOnLibrary])

  // Every library in one alphabetical list: the regular ones, Arcade,
  // Gacha and any unlocked plugin.
  const entries: { key: string; label: string; title: string; icon: ReactNode; active: boolean; count: number | null; onClick: () => void; dropId?: string }[] = [
    ...CATEGORIES.filter((c) => !enabledCategories || enabledCategories.includes(c.id)).map((c) => {
      const n = items.filter((i) => i.categoryId === c.id).length
      return {
        key: c.id, label: c.label, icon: <CategoryIcon id={c.id} />, active: isActiveLibrary(active, c.id), count: n,
        title: t('{label} — {n2}', { label: c.label, n2: plural(n, '{n} item', '{n} items') }),
        onClick: () => onOpenLibrary(c.id), dropId: onDropItemOnLibrary ? c.id : undefined,
      }
    }),
    ...(arcadeOn ? [{ key: 'arcade', label: t('Arcade'), title: t('Arcade — score log, 1cc grid, run tracker'), icon: <ArcadeIcon />, active: active.kind === 'arcade', count: arcadeCount ?? null, onClick: onOpenArcade }] : []),
    ...(gachaOn ? [{ key: 'gacha', label: t('Gacha'), title: t('Gacha — pity on each banner'), icon: <GachaIcon />, active: active.kind === 'gacha', count: gachaCount ?? null, onClick: onOpenGacha }] : []),
    ...(onOpenPlugin ? visiblePlugins ?? [] : []).map((p) => {
      const n = pluginCounts?.[p.slug] ?? 0
      const Icon = p.icon
      return {
        key: `plugin:${p.slug}`, label: p.label, icon: <Icon />, active: active.kind === 'plugin' && active.slug === p.slug, count: n,
        title: t('{label} — {n2}', { label: p.label, n2: plural(n, '{n} item', '{n} items') }),
        onClick: () => onOpenPlugin?.(p.slug),
      }
    }),
  ].sort((x, y) => compareText(x.label, y.label))

  const sidebarClass = [
    'sidebar',
    collapsed ? 'sidebar-icons' : '',
  ].filter(Boolean).join(' ')

  return (
    <aside className={sidebarClass}>
      <div className="sidebar-brand">
        <svg className="brand-logo" viewBox="0 0 128 128" aria-hidden="true">
          <circle cx="64" cy="64" r="46" fill="none" stroke="currentColor" strokeWidth="6" />
          <path d="M64 26 L71.5 56.5 L102 64 L71.5 71.5 L64 102 L56.5 71.5 L26 64 L56.5 56.5 Z" fill="currentColor" />
          <circle cx="64" cy="64" r="6" fill="none" stroke="currentColor" strokeWidth="4" />
        </svg>
        {!collapsed && <span className="sidebar-brand-name">{t('Omnio')}</span>}
        <button
          type="button"
          className="sidebar-toggle"
          onClick={onToggleCollapsed}
          title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
          aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            {collapsed
              ? <path d="M9 6l6 6-6 6" />
              : <path d="M15 6l-6 6 6 6" />}
          </svg>
        </button>
      </div>

      <button
        type="button"
        className={active.kind === 'home' ? 'sidebar-item active' : 'sidebar-item'}
        onClick={onOpenHome}
        title={t('Home')}
      >
        <span className="sidebar-icon"><HomeIcon /></span>
        <span className="sidebar-label">{t('Home')}</span>
      </button>

      {entries.length > 0 && (
        <div className="sidebar-section">
          {!collapsed && <span className="sidebar-section-title">{t('Libraries')}</span>}
          {entries.map((e) => (
            <button
              key={e.key}
              type="button"
              className={e.active ? 'sidebar-item active' : 'sidebar-item'}
              onClick={e.onClick}
              data-drop-library={e.dropId}
              title={e.title}
            >
              <span className="sidebar-icon">{e.icon}</span>
              <span className="sidebar-label">{e.label}</span>
              {!collapsed && e.count != null && <span className="sidebar-count">{e.count}</span>}
            </button>
          ))}
        </div>
      )}

      <div className="sidebar-footer">
        <button type="button" className="sidebar-item" onClick={onOpenSearch} title={t('Search (Ctrl+K)')}>
          <span className="sidebar-icon">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          </span>
          <span className="sidebar-label">{t('Search')}</span>
        </button>
        {onOpenQuickAdd && (
          <button type="button" className="sidebar-item" onClick={onOpenQuickAdd} title={t('Quick add — drop a stub into any library')}>
            <span className="sidebar-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            </span>
            <span className="sidebar-label">{t('Quick add')}</span>
          </button>
        )}
        <button
          type="button"
          className={isActiveSpecial(active, 'calendar') ? 'sidebar-item active' : 'sidebar-item'}
          onClick={onOpenCalendar}
          title={t('Release calendar')}
        >
          <span className="sidebar-icon"><CalendarIcon /></span>
          <span className="sidebar-label">{t('Calendar')}</span>
        </button>
        {onOpenRandomizer && (
          <button type="button" className="sidebar-item" onClick={onOpenRandomizer} title={t('Pick a random backlog item')}>
            <span className="sidebar-icon"><DiceIcon /></span>
            <span className="sidebar-label">{t('Random')}</span>
          </button>
        )}
        {onOpenPlaylists && (
          <button
            type="button"
            className={isActiveSpecial(active, 'playlists') ? 'sidebar-item active' : 'sidebar-item'}
            onClick={onOpenPlaylists}
            title={t('Cross-library playlists')}
          >
            <span className="sidebar-icon"><MusicNoteIcon /></span>
            <span className="sidebar-label">{t('Playlists')}</span>
          </button>
        )}
        <button
          type="button"
          className={isActiveSpecial(active, 'stats') ? 'sidebar-item active' : 'sidebar-item'}
          onClick={onOpenStats}
          title={t('Statistics')}
        >
          <span className="sidebar-icon"><InsightsIcon /></span>
          <span className="sidebar-label">{t('Stats')}</span>
        </button>
        <button
          type="button"
          className={isActiveSpecial(active, 'settings') ? 'sidebar-item active' : 'sidebar-item'}
          onClick={onOpenSettings}
          title={t('Settings')}
        >
          <span className="sidebar-icon"><SettingsIcon /></span>
          <span className="sidebar-label">{t('Settings')}</span>
        </button>
      </div>
    </aside>
  )
}
