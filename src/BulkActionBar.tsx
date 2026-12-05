// Floating action bar that appears when the user has shift-clicked to
// select multiple items. Offers the bulk operations most likely to save
// keystrokes: change status, tag or untag, add to a group, delete.

import { useEffect, useMemo, useState } from 'react'
import type { Item, Collection, GameStatus, MangaStatus, AnimeStatus, SeriesStatus } from './types'
import {
  GAME_STATUS_OPTIONS, MANGA_STATUS_OPTIONS, ANIME_STATUS_OPTIONS, SERIES_STATUS_OPTIONS,
  isMangaLike,
} from './types'
import { CATEGORIES, isAnimeLikeCategory } from './categories'
import type { CategoryId } from './types/items'
import { plural, t } from './i18n'

interface Props {
  items: Item[]                       // full library
  selectedIds: Set<string>
  onClear: () => void
  onApplyStatus: (updater: (item: Item) => Partial<Item>) => void
  onApplyTag: (op: 'add' | 'remove', tag: string) => void
  onApplyRating: (rating: number) => void
  onApplyGenre: (op: 'add' | 'remove', genre: string) => void
  onAddToGroup: (collectionId: string) => void
  onMoveToLibrary: (targetCategoryId: CategoryId) => void
  onDelete: () => void
  onExportHtml: () => void
  /** Shown when exactly two titles are selected. */
  onCompare?: (pair: [Item, Item]) => void
  collections: Collection[]
}

export default function BulkActionBar({
  items, selectedIds, onClear,
  onApplyStatus, onApplyTag, onApplyRating, onApplyGenre, onAddToGroup, onMoveToLibrary, onDelete, onExportHtml, onCompare, collections,
}: Props) {
  const [menu, setMenu] = useState<null | 'status' | 'rating' | 'tag-add' | 'tag-remove' | 'genre-add' | 'genre-remove' | 'group' | 'move'>(null)
  const [draft, setDraft] = useState('')

  const selected = useMemo(
    () => items.filter((i) => selectedIds.has(i.id)),
    [items, selectedIds],
  )

  // A single category means we can offer per-category status options.
  const singleCategory = selected.length > 0 && selected.every((it) => it.categoryId === selected[0].categoryId)
    ? selected[0].categoryId
    : null

  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') { setMenu(null); onClear() } }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClear])

  if (selectedIds.size === 0) return null

  const groupsForCategory = singleCategory
    ? collections.filter((c) => c.categoryId === singleCategory)
    : []

  const statusOptions = (() => {
    if (!singleCategory) return null
    if (singleCategory === 'videojuegos') return GAME_STATUS_OPTIONS.map((s) => ({ value: s.value, label: s.label, apply: () => onApplyStatus(() => ({ gameStatus: s.value as GameStatus })) }))
    if (singleCategory === 'series') return SERIES_STATUS_OPTIONS.map((s) => ({ value: s.value, label: s.label, apply: () => onApplyStatus(() => ({ seriesStatus: s.value as SeriesStatus })) }))
    if (isAnimeLikeCategory(singleCategory)) return ANIME_STATUS_OPTIONS.map((s) => ({ value: s.value, label: s.label, apply: () => onApplyStatus(() => ({ watchStatus: s.value as AnimeStatus })) }))
    if (isMangaLike(singleCategory)) return MANGA_STATUS_OPTIONS.map((s) => ({ value: s.value, label: s.label, apply: () => onApplyStatus(() => ({ mangaStatus: s.value as MangaStatus })) }))
    return null
  })()

  const commitTag = (op: 'add' | 'remove') => {
    const t = draft.trim()
    if (!t) return
    onApplyTag(op, t)
    setDraft('')
    setMenu(null)
  }
  const commitGenre = (op: 'add' | 'remove') => {
    const g = draft.trim()
    if (!g) return
    onApplyGenre(op, g)
    setDraft('')
    setMenu(null)
  }
  const commitRating = (r: number) => {
    onApplyRating(r)
    setMenu(null)
  }

  return (
    <div className="bulk-bar" role="toolbar" aria-label={t('Bulk actions')}>
      <div className="bulk-bar-inner">
        <div className="bulk-count">
          <strong>{selectedIds.size}</strong>
          <span>{plural(selectedIds.size, 'item selected', 'items selected')}</span>
        </div>
        <div className="bulk-actions">
          {statusOptions && (
            <div className="bulk-drop">
              <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'status' ? null : 'status')}>{t('Status ▾')}</button>
              {menu === 'status' && (
                <div className="bulk-menu">
                  {statusOptions.map((o) => (
                    <button key={o.value} type="button" onClick={() => { o.apply(); setMenu(null) }}>{o.label}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="bulk-drop">
            <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'tag-add' ? null : 'tag-add')}>{t('+ Tag')}</button>
            {menu === 'tag-add' && (
              <div className="bulk-menu">
                <input autoFocus placeholder={t('Tag to add')} value={draft} onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitTag('add') }} />
                <button type="button" onClick={() => commitTag('add')}>{t('Add to all')}</button>
              </div>
            )}
          </div>
          <div className="bulk-drop">
            <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'tag-remove' ? null : 'tag-remove')}>{t('− Tag')}</button>
            {menu === 'tag-remove' && (
              <div className="bulk-menu">
                <input autoFocus placeholder={t('Tag to remove')} value={draft} onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitTag('remove') }} />
                <button type="button" onClick={() => commitTag('remove')}>{t('Remove from all')}</button>
              </div>
            )}
          </div>
          <div className="bulk-drop">
            <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'genre-add' ? null : 'genre-add')}>{t('+ Genre')}</button>
            {menu === 'genre-add' && (
              <div className="bulk-menu">
                <input autoFocus placeholder={t('Genre to add')} value={draft} onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitGenre('add') }} />
                <button type="button" onClick={() => commitGenre('add')}>{t('Add to all')}</button>
              </div>
            )}
          </div>
          <div className="bulk-drop">
            <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'genre-remove' ? null : 'genre-remove')}>{t('− Genre')}</button>
            {menu === 'genre-remove' && (
              <div className="bulk-menu">
                <input autoFocus placeholder={t('Genre to remove')} value={draft} onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitGenre('remove') }} />
                <button type="button" onClick={() => commitGenre('remove')}>{t('Remove from all')}</button>
              </div>
            )}
          </div>
          <div className="bulk-drop">
            <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'rating' ? null : 'rating')}>{t('Rating ▾')}</button>
            {menu === 'rating' && (
              <div className="bulk-menu bulk-menu-rating">
                {[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5].map((r) => (
                  <button key={r} type="button" onClick={() => commitRating(r)}>
                    {r === 0 ? t('Clear') : t('★ {r}', { r: r })}
                  </button>
                ))}
              </div>
            )}
          </div>
          {singleCategory && groupsForCategory.length > 0 && (
            <div className="bulk-drop">
              <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'group' ? null : 'group')}>{t('Add to group ▾')}</button>
              {menu === 'group' && (
                <div className="bulk-menu">
                  {groupsForCategory.map((g) => (
                    <button key={g.id} type="button" onClick={() => { onAddToGroup(g.id); setMenu(null) }}>{g.name}</button>
                  ))}
                </div>
              )}
            </div>
          )}
          <div className="bulk-drop">
            <button type="button" className="secondary-btn" onClick={() => setMenu(menu === 'move' ? null : 'move')}>{t('Move to library ▾')}</button>
            {menu === 'move' && (
              <div className="bulk-menu">
                {CATEGORIES.filter((c) => c.id !== singleCategory).map((c) => (
                  <button key={c.id} type="button" onClick={() => { onMoveToLibrary(c.id); setMenu(null) }}>{c.label}</button>
                ))}
              </div>
            )}
          </div>
          {onCompare && selected.length === 2 && (
            <button type="button" className="secondary-btn" onClick={() => onCompare([selected[0], selected[1]])}>{t('Compare')}</button>
          )}
          <button type="button" className="secondary-btn" onClick={onExportHtml}>{t('Export as HTML…')}</button>
          <button type="button" className="danger-btn" onClick={onDelete}>{t('Delete')}</button>
        </div>
        <button type="button" className="bulk-clear" onClick={onClear} title={t('Clear selection (Esc)')}>✕</button>
      </div>
    </div>
  )
}
