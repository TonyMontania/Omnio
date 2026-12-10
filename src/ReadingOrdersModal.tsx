// Reading orders for comic events and story arcs: find an arc on Metron
// or paste a list, then tick off each issue as you read it. Issues of a
// series in your library link to it.

import { useState } from 'react'
import type { AnyItem } from './types'
import { plural, t } from './i18n'
import { isTauriHost } from './utils/ipc-shim'
import { arcIssues, metronReady, searchArcs, type MetronArcHit, type MetronAuth } from './utils/metron'
import { entriesFromArc, entriesFromText, entryLabel, libraryMatch, nextEntry, type ReadingOrder } from './utils/readingOrder'

interface Props {
  items: AnyItem[]
  auth: MetronAuth
  orders: ReadingOrder[]
  onChange: (next: ReadingOrder[]) => void
  onOpenItem: (item: AnyItem) => void
  onClose: () => void
}

type Adding = null | 'metron' | 'paste'

export default function ReadingOrdersModal({ items, auth, orders, onChange, onOpenItem, onClose }: Props) {
  const [openId, setOpenId] = useState<string | null>(orders[0]?.id ?? null)
  const [adding, setAdding] = useState<Adding>(orders.length ? null : 'paste')
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<MetronArcHit[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [pasteName, setPasteName] = useState('')
  const [pasteText, setPasteText] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const canMetron = isTauriHost() && metronReady(auth)
  const open = orders.find((o) => o.id === openId)

  const save = (order: ReadingOrder) => {
    onChange([...orders.filter((o) => o.id !== order.id), order])
    setOpenId(order.id)
    setAdding(null)
  }
  const fail = (e: unknown) => setError(String(e instanceof Error ? e.message : e))

  const search = async () => {
    if (!query.trim()) return
    setBusy(true); setError(''); setHits(null)
    try { setHits((await searchArcs(auth, query.trim())).results ?? []) } catch (e) { fail(e) } finally { setBusy(false) }
  }
  const addArc = async (arc: MetronArcHit) => {
    setBusy(true); setError('')
    try {
      const issues = (await arcIssues(auth, arc.id)).results ?? []
      save({ id: crypto.randomUUID(), name: arc.name ?? query, metronArcId: arc.id, entries: entriesFromArc(issues), read: [] })
      setHits(null); setQuery('')
    } catch (e) { fail(e) } finally { setBusy(false) }
  }
  const addPasted = () => {
    const entries = entriesFromText(pasteText)
    if (!pasteName.trim() || !entries.length) return
    save({ id: crypto.randomUUID(), name: pasteName.trim(), entries, read: [] })
    setPasteName(''); setPasteText('')
  }
  const toggle = (order: ReadingOrder, entryId: string) => {
    const read = order.read.includes(entryId) ? order.read.filter((x) => x !== entryId) : [...order.read, entryId]
    onChange(orders.map((o) => (o.id === order.id ? { ...o, read } : o)))
  }
  const remove = (order: ReadingOrder) => {
    const rest = orders.filter((o) => o.id !== order.id)
    onChange(rest)
    setOpenId(rest[0]?.id ?? null)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 860, width: '95vw', maxHeight: '88vh' }}>
        <div className="modal-header">
          <h2>{t('Reading orders')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body reading-orders">
          <div className="reading-order-tabs" role="tablist" aria-label={t('Reading orders')}>
            {[...orders].sort((a, b) => a.name.localeCompare(b.name)).map((o) => (
              <button key={o.id} type="button" role="tab" aria-selected={!adding && o.id === openId} className={!adding && o.id === openId ? 'pill active' : 'pill'} onClick={() => { setOpenId(o.id); setAdding(null) }}>
                {o.name} <span className="reading-order-count">{o.read.length}/{o.entries.length}</span>
              </button>
            ))}
            <button type="button" className={adding ? 'pill active' : 'pill'} onClick={() => setAdding(canMetron ? 'metron' : 'paste')}>{t('+ New order')}</button>
          </div>

          {adding && (
            <div className="reading-order-new">
              <div className="reading-order-modes">
                <button type="button" className={adding === 'metron' ? 'pill active' : 'pill'} onClick={() => setAdding('metron')}>{t('From Metron')}</button>
                <button type="button" className={adding === 'paste' ? 'pill active' : 'pill'} onClick={() => setAdding('paste')}>{t('Paste a list')}</button>
              </div>
              {adding === 'metron' ? (
                !canMetron ? (
                  <p className="hint">{isTauriHost() ? t('Add your Metron username and password in Settings → Integrations to find story arcs.') : t('Finding story arcs works in the desktop app.')}</p>
                ) : (
                  <>
                    <form className="reading-order-search" onSubmit={(e) => { e.preventDefault(); void search() }}>
                      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('Event or arc, e.g. Civil War')} aria-label={t('Event or arc')} />
                      <button type="submit" className="secondary-btn" disabled={busy || !query.trim()}>{busy ? t('Looking up…') : t('Search')}</button>
                    </form>
                    {hits && (hits.length === 0 ? <p className="hint">{t('No story arcs with that name.')}</p> : (
                      <ul className="reading-order-hits">
                        {hits.map((h) => <li key={h.id}><button type="button" className="link-btn" disabled={busy} onClick={() => void addArc(h)}>{h.name}</button></li>)}
                      </ul>
                    ))}
                  </>
                )
              ) : (
                <>
                  <input value={pasteName} onChange={(e) => setPasteName(e.target.value)} placeholder={t('Name, e.g. Secret Wars')} aria-label={t('Name')} />
                  <textarea value={pasteText} onChange={(e) => setPasteText(e.target.value)} rows={8} placeholder={t('One issue per line, in order: Civil War #1, then Amazing Spider-Man #532…')} aria-label={t('Issues in order')} />
                  <div><button type="button" className="primary-btn" disabled={!pasteName.trim() || !pasteText.trim()} onClick={addPasted}>{t('Save order')}</button></div>
                </>
              )}
              {error && <p className="save-files-error">{error}</p>}
            </div>
          )}

          {!adding && open && (() => {
            const next = nextEntry(open)
            const pct = open.entries.length ? Math.round((open.read.length / open.entries.length) * 100) : 0
            return (
              <div className="reading-order-view">
                <div className="reading-order-head">
                  <div>
                    <strong>{open.name}</strong>
                    <div className="hint">
                      {plural(open.entries.length, '{n} issue', '{n} issues')}{' · '}{t('{pct}% read', { pct })}
                      {next && <>{' · '}{t('Next: {issue}', { issue: entryLabel(next) })}</>}
                    </div>
                  </div>
                  <button type="button" className="ghost-btn" onClick={() => { if (confirmDelete) { remove(open); setConfirmDelete(false) } else setConfirmDelete(true) }} onBlur={() => setConfirmDelete(false)}>
                    {confirmDelete ? t('Click again to delete') : t('Delete order')}
                  </button>
                </div>
                <div className="reading-order-bar"><span style={{ width: `${pct}%` }} /></div>
                <ol className="reading-order-list">
                  {open.entries.map((e) => {
                    const match = libraryMatch(e, items)
                    const done = open.read.includes(e.id)
                    return (
                      <li key={e.id} className={done ? 'done' : e === next ? 'next' : ''}>
                        <input type="checkbox" checked={done} onChange={() => toggle(open, e.id)} aria-label={t('Read {issue}', { issue: entryLabel(e) })} />
                        {e.cover && <img src={e.cover} alt="" loading="lazy" />}
                        <span className="reading-order-label">
                          {match ? <button type="button" className="link-btn" onClick={() => { onOpenItem(match); onClose() }}>{e.series}</button> : e.series}
                          {e.number && <> #{e.number}</>}
                        </span>
                        {e.date && <span className="hint">{e.date.slice(0, 7)}</span>}
                      </li>
                    )
                  })}
                </ol>
              </div>
            )
          })()}
        </div>
      </div>
    </div>
  )
}
