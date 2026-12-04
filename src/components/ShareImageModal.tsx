// Share an image: a card for one title, a collage of what you finished
// in a month, or your top 10. Saved as a PNG or copied to the clipboard.

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Item } from '../types'
import { assetSrc } from '../types'
import { CATEGORIES } from '../categories'
import { locale, plural, t } from '../i18n'
import {
  drawShareImage, finishedInMonth, itemsOf, monthsWithFinishes, topRated, yearsWithRatings,
  type ShareSpec,
} from '../utils/shareImage'

type Mode = 'card' | 'month' | 'top'

interface Props {
  items: Item[]
  /** Opens on the card for this title. */
  item?: Item | null
  blurAdult: boolean
  onClose: () => void
}

function appTheme(): { dark: boolean; accent: string } {
  const app = document.querySelector('.app') ?? document.body
  const style = getComputedStyle(app)
  const m = style.backgroundColor.match(/\d+/g)
  const dark = !m || m.length < 3 ? true : (Number(m[0]) * 299 + Number(m[1]) * 587 + Number(m[2]) * 114) / 1000 < 128
  return { dark, accent: style.getPropertyValue('--accent').trim() || '#c9a227' }
}

const monthName = (month: string) => {
  const s = new Date(`${month}-01T12:00:00`).toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export default function ShareImageModal({ items, item, blurAdult, onClose }: Props) {
  const months = useMemo(() => monthsWithFinishes(items), [items])
  const years = useMemo(() => yearsWithRatings(items), [items])
  const libraries = useMemo(() => CATEGORIES.filter((c) => items.some((i) => i.categoryId === c.id)), [items])
  const [mode, setMode] = useState<Mode>(item ? 'card' : 'month')
  const [month, setMonth] = useState(months[0] ?? new Date().toISOString().slice(0, 7))
  const [library, setLibrary] = useState('all')
  const [year, setYear] = useState('all')
  const [dark, setDark] = useState(() => appTheme().dark)
  const [copied, setCopied] = useState(false)
  const [ready, setReady] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cache = useRef(new Map<string, HTMLImageElement | null>())

  const libraryLabel = library === 'all' ? '' : CATEGORIES.find((c) => c.id === library)?.label ?? ''
  const spec = useMemo<ShareSpec | null>(() => {
    if (mode === 'card') {
      if (!item) return null
      const day = /^\d{4}-\d{2}-\d{2}/.test(item.finishedAt ?? '') ? item.finishedAt!.slice(0, 10) : ''
      const finishedLabel = day ? t('Finished {date}', { date: new Date(`${day}T12:00:00`).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }) }) : undefined
      return { kind: 'card', item, finishedLabel }
    }
    if (mode === 'month') {
      const done = finishedInMonth(items, month, library)
      return { kind: 'month', items: done, title: monthName(month), subtitle: [libraryLabel, plural(done.length, '{n} title finished', '{n} titles finished')].filter(Boolean).join(' · ') }
    }
    const best = topRated(items, library, year)
    return {
      kind: 'top', items: best,
      title: t('My top {n}', { n: best.length }),
      subtitle: [libraryLabel || t('All libraries'), year === 'all' ? t('All time') : year].join(' · '),
    }
  }, [mode, item, items, month, library, year, libraryLabel])
  const empty = !spec || (spec.kind !== 'card' && spec.items.length === 0)

  useEffect(() => {
    if (!spec || empty) return
    let live = true
    const wanted = itemsOf(spec)
    void Promise.all(wanted.map(async (it) => {
      const src = assetSrc(it.cover)
      if (!src) return
      if (!cache.current.has(src)) cache.current.set(src, await loadImage(src))
    })).then(() => {
      const canvas = canvasRef.current
      if (!live || !canvas) return
      const images = new Map(wanted.map((it) => {
        const src = assetSrc(it.cover)
        return [it.id, src ? cache.current.get(src) ?? null : null] as const
      }))
      drawShareImage(canvas, spec, images, { ...appTheme(), dark, blurAdult })
      setReady(true)
    })
    return () => { live = false }
  }, [spec, empty, dark, blurAdult])

  const fileName = () => {
    const base = spec?.kind === 'card' ? spec.item.title : spec?.kind === 'month' ? `${month}` : 'top'
    return `Omnio ${base.replace(/[\\/:*?"<>|]/g, '')}.png`
  }
  const save = () => {
    const canvas = canvasRef.current
    if (!canvas || !ready) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = fileName()
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }
  const copy = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) return
      navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        .then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) })
        .catch(() => { /* the clipboard refused; Save still works */ })
    }, 'image/png')
  }

  const modes: [Mode, string][] = [
    ...(item ? [['card', item.title] as [Mode, string]] : []),
    ['month', t('Month')],
    ['top', t('Top 10')],
  ]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel share-image-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Share an image')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body share-image-body">
          <div className="share-image-options">
            <div className="pills">
              {modes.map(([m, label]) => (
                <button key={m} type="button" className={mode === m ? 'pill active' : 'pill'} onClick={() => setMode(m)}>{label}</button>
              ))}
            </div>
            {mode === 'month' && (
              <label>
                {t('Month')}
                <select value={month} onChange={(e) => setMonth(e.target.value)}>
                  {(months.length ? months : [month]).map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
                </select>
              </label>
            )}
            {mode !== 'card' && (
              <label>
                {t('Library')}
                <select value={library} onChange={(e) => setLibrary(e.target.value)}>
                  <option value="all">{t('All libraries')}</option>
                  {libraries.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </label>
            )}
            {mode === 'top' && (
              <label>
                {t('Year finished')}
                <select value={year} onChange={(e) => setYear(e.target.value)}>
                  <option value="all">{t('All time')}</option>
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
            )}
            <label className="share-image-check">
              <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
              {t('Dark background')}
            </label>
          </div>
          <div className="share-image-preview">
            {empty
              ? <p className="hint">{mode === 'month' ? t('Nothing finished in this month.') : t('Nothing rated here yet.')}</p>
              : <canvas ref={canvasRef} aria-label={t('Image preview')} />}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="secondary-btn" disabled={empty || !ready} onClick={copy}>{copied ? t('Copied') : t('Copy')}</button>
          <button type="button" className="primary-btn" disabled={empty || !ready} onClick={save}>{t('Save PNG')}</button>
        </div>
      </div>
    </div>
  )
}
