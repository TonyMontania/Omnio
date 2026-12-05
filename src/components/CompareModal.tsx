// Two titles side by side: status, rating, year, who made them, progress,
// dates, and the genres and tags they share. Opened from the selection
// bar when exactly two titles are selected.

import { useEffect, type ReactNode } from 'react'
import { useCustomStatusName } from '../app/customStatuses'
import { useRatingText } from '../app/ratingScale'
import { CATEGORIES } from '../categories'
import { t } from '../i18n'
import { XIcon } from '../icons'
import type { AnyItem } from '../types'
import { getCategoryLine, thumbSrc } from '../types'
import { shortDate } from '../utils/datePrefs'
import { formatIsoDate } from '../utils/format'
import { getUniversalStatusOptions, getUniversalStatusValue } from '../utils/statusUniversal'

const CREATOR_FIELDS = ['devs', 'studios', 'directors', 'authors', 'mangaAuthors', 'writers'] as const

function creators(item: AnyItem): string {
  const record = item as unknown as Record<string, unknown>
  for (const key of CREATOR_FIELDS) {
    const v = record[key]
    if (Array.isArray(v) && v.length > 0) return v.join(', ')
  }
  return typeof record.artist === 'string' ? record.artist : ''
}

const list = (item: AnyItem, key: 'genres' | 'tags'): string[] => {
  const v = (item as unknown as Record<string, unknown>)[key]
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

const year = (item: AnyItem): string => {
  const r = item as unknown as Record<string, unknown>
  const y = r.releaseYear ?? (typeof r.releaseDate === 'string' ? r.releaseDate.slice(0, 4) : undefined)
  return typeof y === 'string' || typeof y === 'number' ? String(y) : ''
}

const dateField = (item: AnyItem, key: 'startedAt' | 'finishedAt'): string => {
  const v = (item as unknown as Record<string, unknown>)[key]
  return typeof v === 'string' ? formatIsoDate(v) : ''
}

function Chips({ values, shared }: { values: string[]; shared: Set<string> }) {
  if (values.length === 0) return <span className="compare-empty">—</span>
  return (
    <span className="compare-chips">
      {values.map((v) => <span key={v} className={shared.has(v.toLowerCase()) ? 'shared' : undefined}>{v}</span>)}
    </span>
  )
}

export default function CompareModal({ items, onClose, onOpen }: { items: [AnyItem, AnyItem]; onClose: () => void; onOpen: (item: AnyItem) => void }) {
  const rateText = useRatingText()
  const customName = useCustomStatusName()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const status = (item: AnyItem) => {
    const own = customName(item)
    if (own) return own
    const value = getUniversalStatusValue(item)
    return getUniversalStatusOptions(item.categoryId).find((o) => o.value === value)?.label ?? ''
  }

  const sharedOf = (key: 'genres' | 'tags') => {
    const a = new Set(list(items[0], key).map((v) => v.toLowerCase()))
    return new Set(list(items[1], key).map((v) => v.toLowerCase()).filter((v) => a.has(v)))
  }
  const sharedGenres = sharedOf('genres')
  const sharedTags = sharedOf('tags')

  const rows: { label: string; get: (item: AnyItem) => ReactNode; text?: (item: AnyItem) => string }[] = [
    { label: t('Library'), get: (i) => CATEGORIES.find((c) => c.id === i.categoryId)?.label ?? '' },
    { label: t('Status'), get: status },
    { label: t('Rating'), get: (i) => (i.rating ? rateText(i.rating, i.categoryId) : '') },
    { label: t('Year'), get: year },
    { label: t('By'), get: creators },
    { label: t('Progress'), get: (i) => getCategoryLine(i as never) ?? '' },
    { label: t('Added'), get: (i) => shortDate(new Date(i.createdAt)) },
    { label: t('Started'), get: (i) => dateField(i, 'startedAt') },
    { label: t('Finished'), get: (i) => dateField(i, 'finishedAt') },
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel compare-panel" role="dialog" aria-modal="true" aria-label={t('Compare')} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Compare')}</h2>
          <button type="button" className="icon-btn" aria-label={t('Close')} onClick={onClose}><XIcon size={14} /></button>
        </div>
        <div className="modal-body">
          <table className="compare-table">
            <thead>
              <tr>
                <th />
                {items.map((item) => (
                  <th key={item.id} scope="col">
                    <button type="button" className="compare-head" onClick={() => onOpen(item)} title={t('Open')}>
                      {item.cover
                        ? <img src={thumbSrc(item.cover)} alt="" />
                        : <span className="compare-cover-empty">{item.title.charAt(0).toUpperCase()}</span>}
                      <span className="compare-title">{item.title}</span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const a = row.get(items[0]), b = row.get(items[1])
                if (!a && !b) return null
                const differs = typeof a === 'string' && typeof b === 'string' && a !== b
                return (
                  <tr key={row.label} className={differs ? 'differs' : undefined}>
                    <th scope="row">{row.label}</th>
                    <td>{a || <span className="compare-empty">—</span>}</td>
                    <td>{b || <span className="compare-empty">—</span>}</td>
                  </tr>
                )
              })}
              {(list(items[0], 'genres').length > 0 || list(items[1], 'genres').length > 0) && (
                <tr>
                  <th scope="row">{t('Genres')}</th>
                  {items.map((item) => <td key={item.id}><Chips values={list(item, 'genres')} shared={sharedGenres} /></td>)}
                </tr>
              )}
              {(list(items[0], 'tags').length > 0 || list(items[1], 'tags').length > 0) && (
                <tr>
                  <th scope="row">{t('Tags')}</th>
                  {items.map((item) => <td key={item.id}><Chips values={list(item, 'tags')} shared={sharedTags} /></td>)}
                </tr>
              )}
            </tbody>
          </table>
          {(sharedGenres.size > 0 || sharedTags.size > 0) && <p className="hint compare-legend">{t('Highlighted genres and tags are the ones both have.')}</p>}
        </div>
      </div>
    </div>
  )
}
