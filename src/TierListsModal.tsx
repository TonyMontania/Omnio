// Tier lists: rank titles of a library into rows (S to D by default) and
// save the result as an image. Titles move by dragging, or by clicking a
// title and then the row it goes to (which also works from the keyboard).

import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { AnyItem, Item } from './types'
import { assetSrc, thumbSrc } from './types'
import { adultCover } from './utils/adultContent'
import { CATEGORIES } from './categories'
import { plural, t } from './i18n'
import { ArrowLeftIcon, PlusIcon, TrashIcon, XIcon } from './icons'
import { startPointerDrag } from './utils/pointerDrag'
import { appTheme, loadImage } from './utils/canvasImages'
import { drawTierList } from './utils/tierListImage'
import {
  addTier, fillFromRatings, newTierList, placeItem, poolOf, removeTier, unranked, updateTier, withoutMissing,
  type TierList,
} from './types/tierLists'

interface Props {
  items: AnyItem[]
  tierLists: TierList[]
  setTierLists: Dispatch<SetStateAction<TierList[]>>
  blurAdult: boolean
  onClose: () => void
}

const libraryLabel = (id: string) => (id === 'all' ? t('All libraries') : CATEGORIES.find((c) => c.id === id)?.label ?? id)

function Tile({ item, selected, onPick, onPointerDown }: { item: AnyItem; selected: boolean; onPick: () => void; onPointerDown: (e: React.PointerEvent) => void }) {
  return (
    <button
      type="button"
      className={selected ? 'tier-tile selected' : 'tier-tile'}
      data-tier-item={item.id}
      title={item.title}
      aria-label={item.title}
      aria-pressed={selected}
      onClick={(e) => { e.stopPropagation(); onPick() }}
      onPointerDown={onPointerDown}
    >
      {item.cover
        ? <img {...adultCover(item)} src={thumbSrc(item.cover, 160)} alt="" draggable={false} loading="lazy" />
        : <span>{item.title.slice(0, 2).toUpperCase()}</span>}
    </button>
  )
}

function ExportView({ list, items, blurAdult, onBack }: { list: TierList; items: Map<string, AnyItem>; blurAdult: boolean; onBack: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [dark, setDark] = useState(() => appTheme().dark)
  const [ready, setReady] = useState(false)
  const [copied, setCopied] = useState(false)
  const placed = Object.values(list.rows).flat().length

  useEffect(() => {
    let live = true
    const wanted = list.tiers.flatMap((tier) => list.rows[tier.id] ?? []).map((id) => items.get(id)).filter((i): i is AnyItem => !!i)
    void Promise.all(wanted.map(async (it) => {
      const src = assetSrc(it.cover)
      return [it.id, src ? await loadImage(src) : null] as const
    })).then((pairs) => {
      const canvas = canvasRef.current
      if (!live || !canvas) return
      const subtitle = [libraryLabel(list.categoryId), plural(placed, '{n} title', '{n} titles')].join(' · ')
      drawTierList(canvas, list, subtitle, items as Map<string, Item>, new Map(pairs), { ...appTheme(), dark, blurAdult })
      setReady(true)
    })
    return () => { live = false }
  }, [list, items, dark, blurAdult, placed])

  const save = () => {
    const canvas = canvasRef.current
    if (!canvas || !ready) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `Omnio ${list.name.replace(/[\\/:*?"<>|]/g, '') || 'tier list'}.png`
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

  return (
    <>
      <div className="modal-body tier-export">
        <div className="tier-toolbar">
          <button type="button" className="ghost-btn" onClick={onBack}><ArrowLeftIcon /> {t('Back to the list')}</button>
          <label className="share-image-check">
            <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
            {t('Dark background')}
          </label>
        </div>
        <div className="share-image-preview tier-export-preview">
          <canvas ref={canvasRef} aria-label={t('Image preview')} />
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="ghost-btn" onClick={onBack}>{t('Back')}</button>
        <button type="button" className="secondary-btn" disabled={!ready} onClick={copy}>{copied ? t('Copied') : t('Copy')}</button>
        <button type="button" className="primary-btn" disabled={!ready} onClick={save}>{t('Save PNG')}</button>
      </div>
    </>
  )
}

export default function TierListsModal({ items, tierLists, setTierLists, blurAdult, onClose }: Props) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [newName, setNewName] = useState('')
  const [newLibrary, setNewLibrary] = useState('all')
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items])
  const libraries = useMemo(() => CATEGORIES.filter((c) => items.some((i) => i.categoryId === c.id)), [items])
  const stored = tierLists.find((l) => l.id === openId) ?? null
  const list = useMemo(() => (stored ? withoutMissing(stored, (id) => byId.has(id)) : null), [stored, byId])

  const update = (fn: (l: TierList) => TierList) => {
    if (!openId) return
    setTierLists((all) => all.map((l) => (l.id === openId ? fn(l) : l)))
  }
  const place = (itemId: string, tierId: string | null, beforeId?: string) => {
    if (beforeId === itemId) return
    update((l) => placeItem(l, itemId, tierId, beforeId))
    setSelected(null)
  }

  useEffect(() => {
    if (!selected) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setSelected(null) } }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [selected])

  const create = () => {
    const name = newName.trim() || libraryLabel(newLibrary)
    const created = newTierList(name, newLibrary)
    setTierLists((all) => [...all, created])
    setOpenId(created.id)
    setNewName('')
  }

  const dragFrom = (item: AnyItem) => (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return
    let over: Element | null = null
    const mark = (el: Element | null) => {
      if (over === el) return
      over?.removeAttribute('data-drop-over')
      over = el
      over?.setAttribute('data-drop-over', '')
    }
    const targetOf = (under: Element | null) => under?.closest('[data-tier-drop]') ?? null
    startPointerDrag(e, {
      ghost: () => {
        const g = document.createElement('div')
        g.className = 'item-drag-ghost'
        if (item.cover) {
          const img = document.createElement('img')
          img.src = thumbSrc(item.cover, 80) ?? ''
          g.appendChild(img)
        }
        const s = document.createElement('span')
        s.textContent = item.title
        g.appendChild(s)
        return g
      },
      onStart: () => setSelected(null),
      onMove: (under) => mark(targetOf(under)),
      onDrop: (under) => {
        const target = targetOf(under)
        mark(null)
        if (!target) return
        const tierId = target.getAttribute('data-tier-drop')
        const before = under?.closest('[data-tier-item]')?.getAttribute('data-tier-item') ?? undefined
        place(item.id, tierId === 'pool' ? null : tierId, tierId === 'pool' ? undefined : before)
      },
      onCancel: () => mark(null),
    })
  }

  const pick = (item: AnyItem, tierId: string | null) => {
    if (!selected) { setSelected(item.id); return }
    if (selected === item.id) { setSelected(null); return }
    // A second title clicked: the picked one goes right before it.
    place(selected, tierId, tierId ? item.id : undefined)
  }

  let content
  if (!list) {
    content = (
      <>
        <div className="modal-body tier-home">
          <p className="hint">{t('Rank the titles of a library into rows and save the result as an image.')}</p>
          {tierLists.length > 0 && (
            <ul className="tier-saved">
              {tierLists.map((l) => {
                const placed = Object.values(l.rows).flat().filter((id) => byId.has(id)).length
                return (
                  <li key={l.id}>
                    <button type="button" className="tier-saved-open" onClick={() => { setOpenId(l.id); setConfirmDelete(null) }}>
                      <span className="tier-saved-name">{l.name}</span>
                      <span className="tier-saved-meta">{libraryLabel(l.categoryId)} · {plural(placed, '{n} title ranked', '{n} titles ranked')}</span>
                    </button>
                    {confirmDelete === l.id ? (
                      <button type="button" className="danger-btn" onClick={() => { setTierLists((all) => all.filter((x) => x.id !== l.id)); setConfirmDelete(null) }}>{t('Delete for good')}</button>
                    ) : (
                      <button type="button" className="icon-btn" aria-label={t('Delete {name}', { name: l.name })} title={t('Delete')} onClick={() => setConfirmDelete(l.id)}><TrashIcon /></button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
          <div className="tier-new">
            <h3>{t('New tier list')}</h3>
            <div className="tier-new-row">
              <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t('Name')} aria-label={t('Name')} onKeyDown={(e) => { if (e.key === 'Enter') create() }} />
              <select value={newLibrary} onChange={(e) => setNewLibrary(e.target.value)} aria-label={t('Library')}>
                <option value="all">{t('All libraries')}</option>
                {libraries.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
              <button type="button" className="primary-btn" onClick={create}><PlusIcon size={14} /> {t('Create')}</button>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Close')}</button>
        </div>
      </>
    )
  } else if (exporting) {
    content = <ExportView list={list} items={byId} blurAdult={blurAdult} onBack={() => setExporting(false)} />
  } else {
    const q = query.trim().toLowerCase()
    const pool = unranked(list, items)
      .filter((i) => !q || i.title.toLowerCase().includes(q))
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.title.localeCompare(b.title))
    const shown = pool.slice(0, 300)
    const ratedLeft = unranked(list, items).some((i) => (i.rating ?? 0) > 0)
    const total = poolOf(list, items).length
    const zone = (tierId: string | null) => ({
      'data-tier-drop': tierId ?? 'pool',
      onClick: () => { if (selected) place(selected, tierId) },
    })
    content = (
      <>
        <div className="modal-body tier-editor">
          <div className="tier-toolbar">
            <button type="button" className="ghost-btn" onClick={() => { setOpenId(null); setSelected(null) }}><ArrowLeftIcon /> {t('All tier lists')}</button>
            <input className="tier-name" type="text" value={list.name} aria-label={t('Name')} onChange={(e) => { const name = e.target.value; update((l) => ({ ...l, name, updatedAt: Date.now() })) }} />
            <span className="hint">{libraryLabel(list.categoryId)}</span>
            <span className="tier-toolbar-gap" />
            <button type="button" className="secondary-btn" disabled={!ratedLeft} onClick={() => update((l) => fillFromRatings(l, items))} title={t('Places every rated title that isn\'t ranked yet by its rating.')}>{t('Fill from ratings')}</button>
            <button type="button" className="secondary-btn" onClick={() => update(addTier)}><PlusIcon size={14} /> {t('Add row')}</button>
            <button type="button" className="primary-btn" onClick={() => { setSelected(null); setExporting(true) }}>{t('Save as image')}</button>
          </div>
          <div className="tier-rows">
            {list.tiers.map((tier) => {
              const ids = list.rows[tier.id] ?? []
              return (
                <div key={tier.id} className="tier-row">
                  <div className="tier-label" style={{ background: tier.color }}>
                    <input type="text" value={tier.label} aria-label={t('Row name')} onChange={(e) => { const label = e.target.value; update((l) => updateTier(l, tier.id, { label })) }} />
                    <span className="tier-label-tools">
                      <input type="color" value={tier.color} aria-label={t('Row colour')} onChange={(e) => { const color = e.target.value; update((l) => updateTier(l, tier.id, { color })) }} />
                      {list.tiers.length > 1 && (
                        <button type="button" aria-label={t('Remove row {name}', { name: tier.label })} title={t('Remove row')} onClick={() => update((l) => removeTier(l, tier.id))}><XIcon size={12} /></button>
                      )}
                    </span>
                  </div>
                  <div
                    className={selected ? 'tier-lane armed' : 'tier-lane'}
                    {...zone(tier.id)}
                    role={selected ? 'button' : undefined}
                    tabIndex={selected ? 0 : undefined}
                    aria-label={selected ? t('Move to {name}', { name: tier.label }) : undefined}
                    onKeyDown={(e) => { if (selected && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); place(selected, tier.id) } }}
                  >
                    {ids.map((id) => {
                      const it = byId.get(id)
                      return it ? <Tile key={id} item={it} selected={selected === id} onPick={() => pick(it, tier.id)} onPointerDown={dragFrom(it)} /> : null
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          <div className="tier-pool-head">
            <h3>{t('Not ranked')} <span className="hint">{pool.length} / {total}</span></h3>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Search titles')} aria-label={t('Search titles')} />
          </div>
          <div
            className={selected ? 'tier-pool armed' : 'tier-pool'}
            {...zone(null)}
            role={selected ? 'button' : undefined}
            tabIndex={selected ? 0 : undefined}
            aria-label={selected ? t('Take out of the list') : undefined}
            onKeyDown={(e) => { if (selected && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); place(selected, null) } }}
          >
            {shown.map((it) => <Tile key={it.id} item={it} selected={selected === it.id} onPick={() => pick(it, null)} onPointerDown={dragFrom(it)} />)}
            {pool.length === 0 && <p className="hint">{total === 0 ? t('This library has no titles yet.') : q ? t('No titles match your search.') : t('Every title is ranked.')}</p>}
            {pool.length > shown.length && <p className="hint">{t('Showing the first {n}. Search to find the rest.', { n: shown.length })}</p>}
          </div>
        </div>
        <div className="modal-footer">
          <p className="tier-hint" role="status">{selected ? t('Now click the row for {title}, or another title to put it before that one. Esc cancels.', { title: byId.get(selected)?.title ?? '' }) : t('Drag titles into the rows, or click one and then its row.')}</p>
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Close')}</button>
        </div>
      </>
    )
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel tier-lists-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{list ? list.name || t('Tier list') : t('Tier lists')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        {content}
      </div>
    </div>
  )
}
