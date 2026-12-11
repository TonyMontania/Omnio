// Kobo and KOReader → Books library: reading status and progress, time
// spent reading (as reading sessions) and highlights. Both databases are
// only read. Books already in the library are updated, the rest can be
// added. Status and progress only move forward.

import { useMemo, useState } from 'react'
import type { AnyItem, Item } from './types'
import { plural, t } from './i18n'
import { isTauriHost } from './utils/ipc-shim'
import { ereaderPatch, formatMinutes, fromKobo, fromKoreader, matchBook, readKoreaderHighlights, type Ereader, type EreaderBook } from './utils/ereader'

interface Props {
  existingItems: Item[]
  initial?: Ereader
  onApply: (updates: Map<string, Partial<AnyItem>>, creates: Item[]) => void
  onClose: () => void
}

type Action = 'update' | 'create' | 'skip'

export default function EreaderSyncModal({ existingItems, initial = 'kobo', onApply, onClose }: Props) {
  const [kind, setKind] = useState<Ereader>(initial)
  const [path, setPath] = useState('')
  const [books, setBooks] = useState<EreaderBook[]>([])
  const [actions, setActions] = useState<Record<string, Action>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const matches = useMemo(() => new Map(books.map((b) => [b.key, matchBook(existingItems, b.title, b.authors)])), [books, existingItems])

  const setResult = (found: EreaderBook[]) => {
    setBooks(found)
    const init: Record<string, Action> = {}
    const active = (b: EreaderBook) => b.started || b.finished || b.highlights.length > 0 || b.sessions.length > 0
    for (const b of found) init[b.key] = matchBook(existingItems, b.title, b.authors) ? 'update' : active(b) ? 'create' : 'skip'
    setActions(init)
  }

  const pick = async () => {
    const picked = await window.ipcRenderer.invoke('dialog:pick-directory', kind === 'kobo' ? t('Pick your Kobo drive') : t('Pick your KOReader folder')) as string | null
    if (picked) setPath(picked)
  }

  const read = async () => {
    setBusy(true); setError(null)
    try {
      const raw = await window.ipcRenderer.invoke('ereader:read', kind, path.trim()) as Record<string, unknown>[]
      const found = raw.map(kind === 'kobo' ? fromKobo : fromKoreader).filter((b): b is EreaderBook => !!b)
      setResult(found)
      if (found.length === 0) setError(t('No books found.'))
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setBusy(false)
    }
  }

  // KOReader's statistics have no highlights; its JSON export adds them.
  const addHighlights = async (file: File) => {
    setError(null)
    try {
      const docs = readKoreaderHighlights(await file.text())
      const next = [...books]
      for (const d of docs) {
        const at = next.findIndex((b) => b.title.toLowerCase() === d.title.toLowerCase())
        if (at >= 0) next[at] = { ...next[at], highlights: [...next[at].highlights, ...d.highlights] }
        else next.push({ key: `koreader-hl:${d.title}`, title: d.title, authors: d.author ? [d.author] : [], finished: false, started: false, sessions: [], highlights: d.highlights })
      }
      setResult(next)
    } catch {
      setError(t('This file is not a KOReader highlights export (JSON).'))
    }
  }

  const counts = { update: 0, create: 0 }
  for (const b of books) {
    const a = actions[b.key]
    if (a === 'update' && matches.get(b.key)) counts.update++
    else if (a === 'create') counts.create++
  }

  const apply = () => {
    const updates = new Map<string, Partial<AnyItem>>()
    const creates: Item[] = []
    const now = Date.now()
    for (const b of books) {
      const a = actions[b.key]
      const match = matches.get(b.key)
      if (a === 'update' && match) {
        const patch = ereaderPatch(match, b)
        if (Object.keys(patch).length) updates.set(match.id, patch)
      } else if (a === 'create') {
        creates.push({ ...ereaderPatch(undefined, b), id: crypto.randomUUID(), categoryId: 'libros', title: b.title, createdAt: now } as Item)
      }
    }
    onApply(updates, creates)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Sync from Kobo or KOReader')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          {!isTauriHost() ? (
            <p className="hint">{t('E-reader sync works in the desktop app.')}</p>
          ) : (
            <>
              <div className="reading-order-modes" role="group" aria-label={t('E-reader')}>
                {(['kobo', 'koreader'] as Ereader[]).map((k) => (
                  <button key={k} type="button" className={kind === k ? 'pill active' : 'pill'} aria-pressed={kind === k} onClick={() => { setKind(k); setBooks([]); setPath(''); setError(null) }}>
                    {k === 'kobo' ? 'Kobo' : 'KOReader'}
                  </button>
                ))}
              </div>
              <p className="hint">
                {kind === 'kobo'
                  ? t('Plug in your Kobo and pick its drive. Brings reading status, progress, time spent reading and highlights.')
                  : t('Pick the KOReader folder (on the device or a copy). Brings progress and the time and pages read each day. For highlights, add the JSON from Export highlights.')}
                {' '}{t('Nothing on the device is changed.')}
              </p>
              <div className="importer-summary" style={{ marginTop: 4 }}>
                <input type="text" value={path} onChange={(e) => setPath(e.target.value)} placeholder={kind === 'kobo' ? t('e.g. E:\\') : t('e.g. E:\\koreader')} style={{ flex: 1, minWidth: 240 }} />
                <button type="button" className="secondary-btn" onClick={() => void pick()}>{t('Browse…')}</button>
                <button type="button" className="secondary-btn" disabled={busy || !path.trim()} onClick={() => void read()}>{busy ? t('Reading…') : t('Read library')}</button>
                {kind === 'koreader' && (
                  <>
                    <input type="file" accept=".json" id="koreader-highlights" style={{ display: 'none' }} onChange={(e) => { if (e.target.files?.[0]) void addHighlights(e.target.files[0]); e.target.value = '' }} />
                    <label htmlFor="koreader-highlights" className="secondary-btn">{t('Add highlights (JSON)')}</label>
                  </>
                )}
              </div>
            </>
          )}
          {error && <p className="save-files-error">{error}</p>}
          {books.length > 0 && (
            <>
              <div className="importer-summary">
                <span>{t('{rows} books found', { rows: books.length })}</span>
                <span className="importer-new">{t('{n} to update', { n: counts.update })}</span>
                <span className="importer-new">{t('{n} to add', { n: counts.create })}</span>
              </div>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead>
                    <tr>
                      <th>{t('Title')}</th>
                      <th style={{ width: 80 }}>{t('Progress')}</th>
                      <th style={{ width: 100 }}>{t('Time')}</th>
                      <th style={{ width: 90 }}>{t('Highlights')}</th>
                      <th style={{ width: 170 }}>{t('In your library')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((b) => {
                      const match = matches.get(b.key)
                      const minutes = b.sessions.reduce((n, s) => n + s.minutes, 0)
                      return (
                        <tr key={b.key} className={actions[b.key] === 'skip' ? 'dupe' : ''}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.title}</div>
                            <div className="hint" style={{ margin: 0, fontSize: 11 }}>{b.authors.join(', ')}</div>
                          </td>
                          <td>{b.finished ? t('Finished') : b.percent ? `${Math.round(b.percent * 100)}%` : '—'}</td>
                          <td>{minutes ? formatMinutes(minutes) : '—'}</td>
                          <td>{b.highlights.length || '—'}</td>
                          <td>
                            <select value={actions[b.key]} onChange={(e) => setActions((s) => ({ ...s, [b.key]: e.target.value as Action }))} aria-label={t('What to do with {title}', { title: b.title })}>
                              {match && <option value="update">{t('Update “{title}”', { title: match.title })}</option>}
                              <option value="create">{t('Add as new')}</option>
                              <option value="skip">{t('Skip')}</option>
                            </select>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        {books.length > 0 && (
          <div className="modal-footer">
            <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
            <button type="button" className="primary-btn" disabled={counts.update + counts.create === 0} onClick={apply}>
              {plural(counts.update + counts.create, 'Sync {n} book', 'Sync {n} books')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
