// Widget-board home screen (prototype of DEFERRED style D). Renders the
// user's saved widget layout — or the default one — in an editable
// grid. Edit mode adds per-widget controls (move up/down, resize,
// remove) and an "Add widget" picker; the parent persists the new
// layout via `onSaveLayout`.

import { useEffect, useMemo, useState } from 'react'
import type { Item } from '../types'
import type { ArcadeGame } from '../types/arcade'
import type { GachaGame } from '../types/gacha'
import type { CategoryId } from '../types/items'
import { CATEGORIES } from '../categories'
import './widgets'         // side-effect: registers built-in widgets
import './listWidgets'
import {
  getHomeWidget, listHomeWidgets, DEFAULT_HOME_LAYOUT,
  type HomeWidgetSlot, type WidgetSize, type HomeContext,
} from './registry'
import WidgetPreview from './WidgetPreview'
import type { PluginPageMeta } from '../plugins/registry'
import { CheckIcon, HomeIcon, PencilIcon } from '../icons'
import { greeting, welcomeLine } from './welcome'
import { locale, t } from '../i18n'
import { startPointerDrag } from '../utils/pointerDrag'
import GettingStarted, { type GuideActions } from './GettingStarted'
import type { GuideStep } from './guideSteps'

interface Props {
  items: Item[]
  arcadeGames: ArcadeGame[]
  gachaGames?: GachaGame[]
  enabledCategories?: string[]
  layout?: readonly HomeWidgetSlot[]      // undefined = fall back to default
  onSaveLayout: (next: HomeWidgetSlot[]) => void
  onOpenCategory: (id: CategoryId) => void
  onOpenItem: (item: Item) => void
  onOpenCalendar: () => void
  onOpenStats: () => void
  onOpenArcade: () => void
  onOpenGacha?: () => void
  onOpenSettings: () => void
  onOpenSearch: () => void
  onOpenRandomizer?: () => void
  onQuickAdd?: (categoryId: CategoryId, title: string) => void
  /** IsThereAnyDeal key and country, for the deals widget. */
  priceSettings?: { itadApiKey?: string; priceCountry?: string }
  onPatchItem?: (item: Item, patch: Partial<Item>, message: string) => void
  setPageMeta: (meta: PluginPageMeta | null) => void
  /** The getting started card; null when it's hidden. */
  guide?: { steps: GuideStep[]; actions: Omit<GuideActions, 'editHome'>; onHide: () => void } | null
}

const SIZE_LABELS: Record<WidgetSize, string> = {
  small: t('Small'), medium: t('Medium'), large: t('Full width'),
}
// CSS grid column-span per size. The board itself is a 4-column grid.
const SIZE_SPAN: Record<WidgetSize, number> = { small: 1, medium: 2, large: 4 }

export default function HomeBoard(props: Props) {
  const {
    items, arcadeGames, gachaGames, enabledCategories, layout, onSaveLayout,
    onOpenCategory, onOpenItem, onOpenCalendar, onOpenStats, onOpenArcade, onOpenGacha,
    onQuickAdd, setPageMeta, guide, priceSettings, onPatchItem,
  } = props

  const [editing, setEditing] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  // Drag to reorder in edit mode, on pointer events (see utils/pointerDrag).
  // `dragIdx`/`dragOverIdx` are null when nothing is being dragged.
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null)
  const [filterIdx, setFilterIdx] = useState<number | null>(null)

  const today = useMemo(() => new Date(), [])
  const hello = greeting(today)
  const line = useMemo(() => welcomeLine(items, today), [items, today])
  const dateLabel = today.toLocaleDateString(locale(), { weekday: 'long', month: 'long', day: 'numeric' })

  // Greeting, date and the layout buttons live in the app's top bar.
  useEffect(() => {
    setPageMeta({
      icon: <HomeIcon />,
      title: t('Home'),
      actions: (
        <div className="ctl">
          <span className="home-date">{dateLabel}</span>
          {editing && <button type="button" className="secondary-btn" onClick={() => setPickerOpen(true)}>{t('+ Add widget')}</button>}
          <button type="button" className={`home-edit-layout ${editing ? 'add-btn' : 'secondary-btn'}`} onClick={() => setEditing((v) => !v)}>
            {editing ? <><CheckIcon size={14} />{t('Done')}</> : <><PencilIcon size={14} />{t('Edit layout')}</>}
          </button>
        </div>
      ),
    })
  }, [dateLabel, editing, setPageMeta])

  // The layout coming from settings might be empty (user cleared everything)
  // or missing (never touched). Both fall back to the default so the board
  // never renders as literally blank. `EmptyHint` handles the truly-blank
  // case by being seeded by the user.
  const effectiveLayout: readonly HomeWidgetSlot[] = layout && layout.length > 0
    ? layout
    : (layout === undefined ? DEFAULT_HOME_LAYOUT : [{ id: 'empty-hint', size: 'large' as WidgetSize }])
  const cats = enabledCategories ?? CATEGORIES.map((c) => c.id)

  const ctx: HomeContext = {
    items, arcadeGames, gachaGames, enabledCategories: cats,
    onOpenItem, onOpenCategory, onOpenCalendar, onOpenStats, onOpenArcade, onOpenGacha,
    onQuickAdd,
    priceSettings,
    onPatchItem,
  }
  const libraryOptions = CATEGORIES.filter((c) => cats.includes(c.id))
  const ctxFor = (slot: HomeWidgetSlot): HomeContext => {
    if (!slot.categories || slot.categories.length === 0) return ctx
    const only = new Set(slot.categories)
    return { ...ctx, items: items.filter((i) => only.has(i.categoryId)) }
  }
  const filterLabel = (slot: HomeWidgetSlot): string | null => {
    if (!slot.categories || slot.categories.length === 0) return null
    const names = slot.categories.map((id) => CATEGORIES.find((c) => c.id === id)?.label ?? id)
    return names.length <= 2 ? names.join(' · ') : `${names.length} libraries`
  }

  const commit = (next: HomeWidgetSlot[]) => onSaveLayout(next)

  const move = (idx: number, delta: -1 | 1) => {
    const next = [...effectiveLayout]
    const target = idx + delta
    if (target < 0 || target >= next.length) return
    ;[next[idx], next[target]] = [next[target], next[idx]]
    commit(next)
  }
  const remove = (idx: number) => {
    const next = effectiveLayout.filter((_, i) => i !== idx)
    commit(next)
  }
  const resize = (idx: number, size: WidgetSize) => {
    const next = effectiveLayout.map((s, i) => i === idx ? { ...s, size } : s)
    commit(next)
  }
  const toggleLibrary = (idx: number, categoryId: string) => {
    const next = effectiveLayout.map((s, i) => {
      if (i !== idx) return s
      const current = new Set(s.categories ?? [])
      if (current.has(categoryId)) current.delete(categoryId)
      else current.add(categoryId)
      return { ...s, categories: current.size > 0 ? Array.from(current) : undefined }
    })
    commit(next)
  }
  // Move a slot from `from` to just before `to`. `to` is expressed in
  // pre-move indices, so if it's greater than `from` we account for the
  // gap left behind by the removal. Used by the drop handler.
  const reorder = (from: number, to: number) => {
    if (from === to) return
    const next = [...effectiveLayout]
    const [moved] = next.splice(from, 1)
    const insertAt = to > from ? to - 1 : to
    next.splice(insertAt, 0, moved)
    commit(next)
  }
  const add = (id: string) => {
    const w = getHomeWidget(id)
    if (!w) return
    commit([...effectiveLayout.filter((s) => s.id !== 'empty-hint'), { id, size: w.defaultSize }])
    setPickerOpen(false)
  }

  // Hide widgets already on the board (each is a singleton for now) and
  // the meta "empty hint" that only surfaces when the board is empty.
  const placed = new Set(effectiveLayout.map((s) => s.id))
  const availableToAdd = listHomeWidgets().filter((w) => w.id !== 'empty-hint' && !placed.has(w.id))

  return (
    <div className="home">
      {editing && (
        <div className="home-edit-bar">
          <span className="hint">{t('Drag widgets to reorder them, or use ↑ / ↓. Resize, filter by library or remove each one from its header.')}</span>
        </div>
      )}

      <div className="content-scroll">
        <header className="home-welcome">
          <h1>{hello}</h1>
          <p>{line}</p>
        </header>
        {guide && !editing && <GettingStarted steps={guide.steps} actions={{ ...guide.actions, editHome: () => setEditing(true) }} onHide={guide.onHide} />}
        <div className="home-board">
          {effectiveLayout.map((slot, idx) => {
            const w = getHomeWidget(slot.id)
            if (!w) return null
            const body = w.render(ctxFor(slot), slot.size)
            const filtered = filterLabel(slot)
            // Widgets that opt into self-hiding (like "On this day")
            // return null when they have nothing to show. Skip the
            // whole card outside of edit mode so the board stays
            // clean instead of surfacing an empty header. In edit
            // mode we still render the frame so the user can move,
            // resize or remove it.
            if (body === null && !editing) return null
            const isDragging = dragIdx === idx
            const isDropTarget = editing && dragIdx !== null && dragOverIdx === idx && dragIdx !== idx
            const cls = [
              `home-widget span-${slot.size}`,
              editing ? 'editing' : '',
              isDragging ? 'dragging' : '',
              isDropTarget ? (dragIdx !== null && dragIdx < idx ? 'drop-after' : 'drop-before') : '',
            ].filter(Boolean).join(' ')
            return (
              <section
                key={`${slot.id}-${idx}`}
                className={cls}
                style={{ gridColumn: `span ${SIZE_SPAN[slot.size]}` }}
                data-widget-idx={idx}
                onPointerDown={editing ? (e) => {
                  if (e.pointerType === 'touch') return
                  if ((e.target as Element).closest('button, select, input, a')) return
                  const overOf = (el: Element | null) => {
                    const v = el?.closest('[data-widget-idx]')?.getAttribute('data-widget-idx')
                    return v == null ? null : Number(v)
                  }
                  startPointerDrag(e, {
                    onStart: () => setDragIdx(idx),
                    onMove: (el) => setDragOverIdx(overOf(el)),
                    onDrop: (el) => {
                      const over = overOf(el)
                      if (over !== null && over !== idx) reorder(idx, idx < over ? over + 1 : over)
                      setDragIdx(null)
                      setDragOverIdx(null)
                    },
                    onCancel: () => { setDragIdx(null); setDragOverIdx(null) },
                  })
                } : undefined}
              >
                <header className="home-widget-header">
                  <h2>
                    {editing && <span className="home-widget-grip" title={t('Drag to reorder')} aria-hidden>⋮⋮</span>}
                    {w.label}
                    {filtered && <span className="home-widget-filter-tag">{filtered}</span>}
                  </h2>
                  {editing && (
                    <div className="home-widget-controls">
                      <button type="button" title={t('Move up')} onClick={() => move(idx, -1)} disabled={idx === 0}>↑</button>
                      <button type="button" title={t('Move down')} onClick={() => move(idx, +1)} disabled={idx === effectiveLayout.length - 1}>↓</button>
                      <select
                        title={t('Resize')}
                        value={slot.size}
                        onChange={(e) => resize(idx, e.target.value as WidgetSize)}
                      >
                        {w.sizesSupported.map((s) => (
                          <option key={s} value={s}>{SIZE_LABELS[s]}</option>
                        ))}
                      </select>
                      {w.libraryFilter !== false && (
                        <button type="button" title={t('Choose which libraries this widget shows')} className={filtered ? 'active' : ''} onClick={() => setFilterIdx(filterIdx === idx ? null : idx)}>{t('Libraries')}</button>
                      )}
                      <button type="button" className="danger" title={t('Remove')} onClick={() => remove(idx)}>✕</button>
                    </div>
                  )}
                </header>
                {editing && filterIdx === idx && (
                  <div className="home-widget-libraries">
                    <span className="hint">{t('Show items from:')}</span>
                    {libraryOptions.map((c) => (
                      <label key={c.id}>
                        <input type="checkbox" checked={slot.categories?.includes(c.id) ?? false} onChange={() => toggleLibrary(idx, c.id)} />
                        {c.label}
                      </label>
                    ))}
                    <span className="hint">{filtered ? '' : t('Nothing checked = every library.')}</span>
                  </div>
                )}
                <div className="home-widget-body">{body ?? <p className="hint">{t('Nothing to show right now — will appear on the right day.')}</p>}</div>
              </section>
            )
          })}
        </div>
      </div>

      {pickerOpen && (
        <div className="modal-overlay" onClick={() => setPickerOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 780, width: '92vw', maxHeight: '86vh', display: 'flex', flexDirection: 'column' }}>
            <div className="modal-header">
              <h2>{t('Add widget')}</h2>
              <button type="button" className="panel-close" onClick={() => setPickerOpen(false)}>✕</button>
            </div>
            <div className="modal-body" style={{ overflowY: 'auto' }}>
              {availableToAdd.length === 0
                ? <p className="hint">{t('Every widget is already on your board.')}</p>
                : <ul className="home-widget-picker">
                    {availableToAdd.map((w) => (
                      <li key={w.id}>
                        <button type="button" onClick={() => add(w.id)}>
                          <span className="picker-art"><WidgetPreview id={w.id} /></span>
                          <span className="picker-title">{w.label}</span>
                          <span className="picker-desc">{w.description}</span>
                          <span className="picker-sizes">
                            {w.sizesSupported.map((sz) => <span key={sz}>{sz}</span>)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
