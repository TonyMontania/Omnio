// Persistent left sidebar. Brand + Home + every enabled library + a
// utility footer (Search / Calendar / Random / Stats / Settings).

import type { Item, Collection } from './types'
import { CATEGORIES } from './categories'
import type { CategoryId } from './types/items'
import {
  CategoryIcon, HomeIcon, CalendarIcon, InsightsIcon, SettingsIcon, DiceIcon,
  MusicNoteIcon, GachaIcon,
} from './icons'
import { useState } from 'react'
import type { PluginDef } from './plugins/registry'
import { plural, t } from './i18n'

// Sprint H — MIME-ish payload for the drag-to-sidebar move gesture.
// Cards set this on dragstart; sidebar library entries listen for it.
// Kept as a const so a typo can't split source and target apart.
export const OMNIO_ITEM_DRAG_TYPE = 'application/x-omnio-item'

// Visual Novels used to live in the "Extras" bucket, split off from
// the other libraries in the sidebar. Tony wanted it treated as a
// first-class library — it IS a library — so the set is intentionally
// empty. Kept as a set (not deleted) so future extras (arcade-shaped
// pseudo-libraries, plugins in beta) can be added here without
// touching the render logic.
const EXTRA_CATEGORY_IDS = new Set<string>()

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

  // Sprint H — which library entry is currently being hovered by a
  // card drag. Rendered as a soft accent-tinted highlight so the
  // user sees what they're about to hit before they let go.
  const [dropHoverCat, setDropHoverCat] = useState<string | null>(null)
  const canAcceptDrop = (e: React.DragEvent) => onDropItemOnLibrary && e.dataTransfer.types.includes(OMNIO_ITEM_DRAG_TYPE)
  const onLibraryDragOver = (e: React.DragEvent, catId: string) => {
    if (!canAcceptDrop(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dropHoverCat !== catId) setDropHoverCat(catId)
  }
  const onLibraryDrop = (e: React.DragEvent, catId: string) => {
    if (!canAcceptDrop(e)) return
    e.preventDefault()
    const id = e.dataTransfer.getData(OMNIO_ITEM_DRAG_TYPE)
    if (id) onDropItemOnLibrary?.(id, catId)
    setDropHoverCat(null)
  }
  const onLibraryDragLeave = (catId: string) => {
    setDropHoverCat((c) => c === catId ? null : c)
  }

  const enabledCats = CATEGORIES.filter((c) => !enabledCategories || enabledCategories.includes(c.id))
  const cats = enabledCats.filter((c) => !EXTRA_CATEGORY_IDS.has(c.id))
  const extraCats = enabledCats.filter((c) => EXTRA_CATEGORY_IDS.has(c.id))
  const plugins = onOpenPlugin ? (visiblePlugins ?? []) : []
  const showExtras = arcadeOn || gachaOn || extraCats.length > 0 || plugins.length > 0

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

      {cats.length > 0 && (
        <div className="sidebar-section">
          {!collapsed && <span className="sidebar-section-title">{t('Libraries')}</span>}
          {cats.map((c) => {
            const n = items.filter((i) => i.categoryId === c.id).length
            const dropping = dropHoverCat === c.id
            return (
              <button
                key={c.id}
                type="button"
                className={
                  (isActiveLibrary(active, c.id) ? 'sidebar-item active' : 'sidebar-item') +
                  (dropping ? ' drop-target' : '')
                }
                onClick={() => onOpenLibrary(c.id)}
                onDragOver={(e) => onLibraryDragOver(e, c.id)}
                onDrop={(e) => onLibraryDrop(e, c.id)}
                onDragLeave={() => onLibraryDragLeave(c.id)}
                title={t('{label} — {n2}', { label: c.label, n2: plural(n, '{n} item', '{n} items') })}
              >
                <span className="sidebar-icon"><CategoryIcon id={c.id} /></span>
                <span className="sidebar-label">{c.label}</span>
                {!collapsed && <span className="sidebar-count">{n}</span>}
              </button>
            )
          })}
        </div>
      )}

      {showExtras && (
        <div className="sidebar-section">
          {!collapsed && <span className="sidebar-section-title">{t('Extras')}</span>}
          {arcadeOn && (
            <button
              type="button"
              className={active.kind === 'arcade' ? 'sidebar-item active' : 'sidebar-item'}
              onClick={onOpenArcade}
              title={t('Arcade — score log, 1cc grid, run tracker')}
            >
              <span className="sidebar-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="6" width="18" height="12" rx="2" />
                  <path d="M8 10v4M6 12h4" />
                  <circle cx="15" cy="11" r="1" fill="currentColor" />
                  <circle cx="17.5" cy="13.5" r="1" fill="currentColor" />
                </svg>
              </span>
              <span className="sidebar-label">{t('Arcade')}</span>
              {!collapsed && arcadeCount != null && <span className="sidebar-count">{arcadeCount}</span>}
            </button>
          )}
          {gachaOn && (
            <button
              type="button"
              className={active.kind === 'gacha' ? 'sidebar-item active' : 'sidebar-item'}
              onClick={onOpenGacha}
              title={t('Gacha — pity on each banner')}
            >
              <span className="sidebar-icon"><GachaIcon /></span>
              <span className="sidebar-label">{t('Gacha')}</span>
              {!collapsed && gachaCount != null && <span className="sidebar-count">{gachaCount}</span>}
            </button>
          )}
          {extraCats.map((c) => {
            const n = items.filter((i) => i.categoryId === c.id).length
            const dropping = dropHoverCat === c.id
            return (
              <button
                key={c.id}
                type="button"
                className={
                  (isActiveLibrary(active, c.id) ? 'sidebar-item active' : 'sidebar-item') +
                  (dropping ? ' drop-target' : '')
                }
                onClick={() => onOpenLibrary(c.id)}
                onDragOver={(e) => onLibraryDragOver(e, c.id)}
                onDrop={(e) => onLibraryDrop(e, c.id)}
                onDragLeave={() => onLibraryDragLeave(c.id)}
                title={t('{label} — {n2}', { label: c.label, n2: plural(n, '{n} item', '{n} items') })}
              >
                <span className="sidebar-icon"><CategoryIcon id={c.id} /></span>
                <span className="sidebar-label">{c.label}</span>
                {!collapsed && <span className="sidebar-count">{n}</span>}
              </button>
            )
          })}
          {plugins.map((p) => {
            const n = pluginCounts?.[p.slug] ?? 0
            const isActive = active.kind === 'plugin' && active.slug === p.slug
            const Icon = p.icon
            return (
              <button
                key={p.slug}
                type="button"
                className={isActive ? 'sidebar-item active' : 'sidebar-item'}
                onClick={() => onOpenPlugin?.(p.slug)}
                title={t('{label} — {n2}', { label: p.label, n2: plural(n, '{n} item', '{n} items') })}
              >
                <span className="sidebar-icon"><Icon /></span>
                <span className="sidebar-label">{p.label}</span>
                {!collapsed && <span className="sidebar-count">{n}</span>}
              </button>
            )
          })}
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
