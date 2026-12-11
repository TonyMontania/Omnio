// Calibre library → Books library. Reads the library folder's
// metadata.db (read-only) with authors, series and number, tags, rating,
// description, ISBN, formats and covers. Covers are copied into Omnio's
// own folder so the library stays portable.

import { useMemo, useState } from 'react'
import type { Item } from './types'
import { plural, t } from './i18n'
import { isTauriHost } from './utils/ipc-shim'
import { assetBasename } from './utils/files'
import { calibreItem, type CalibreBook } from './utils/calibreImport'

interface Props {
  existingItems: Item[]
  onImport: (items: Item[]) => void
  onClose: () => void
}

const norm = (s: string) => s.trim().toLowerCase()

export default function CalibreImporter({ existingItems, onImport, onClose }: Props) {
  const [folder, setFolder] = useState('')
  const [books, setBooks] = useState<CalibreBook[]>([])
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const inLibrary = useMemo(() => {
    const keys = new Set<string>()
    for (const i of existingItems) {
      if (i.categoryId !== 'libros') continue
      keys.add(norm(i.title))
      if (i.isbn) keys.add(i.isbn)
    }
    return keys
  }, [existingItems])
  const isDupe = (b: CalibreBook) => inLibrary.has(norm(b.title)) || (!!b.isbn && inLibrary.has(b.isbn))
  const dupeCount = books.filter(isDupe).length

  const pick = async () => {
    const picked = await window.ipcRenderer.invoke('dialog:pick-directory', t('Pick your Calibre library folder')) as string | null
    if (picked) setFolder(picked)
  }

  const read = async () => {
    setBusy(t('Reading…')); setError(null)
    try {
      const found = await window.ipcRenderer.invoke('calibre:library', folder.trim()) as CalibreBook[]
      setBooks(found)
      setSelected(new Set(found.filter((b) => !isDupe(b)).map((b) => b.id)))
      if (found.length === 0) setError(t('This Calibre library has no books.'))
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setBusy(null)
    }
  }

  const toggle = (id: number) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n })

  const handleImport = async () => {
    const chosen = books.filter((b) => selected.has(b.id))
    const now = Date.now()
    const out: Item[] = []
    for (let i = 0; i < chosen.length; i++) {
      const b = chosen[i]
      setBusy(t('Copying covers {done} of {total}…', { done: i, total: chosen.length }))
      let cover: string | undefined
      if (b.cover) {
        const data = await window.ipcRenderer.invoke('image:read-path', b.cover) as string | null
        if (data) cover = (await window.ipcRenderer.invoke('image:save', 'libros', 'cover', data, assetBasename(b.title, 'cover')) as string | null) ?? undefined
      }
      out.push({
        ...calibreItem(b),
        id: crypto.randomUUID(),
        categoryId: 'libros',
        title: b.title,
        cover,
        createdAt: b.added ? Date.parse(b.added) || now : now,
      } as Item)
    }
    setBusy(null)
    if (out.length > 0) onImport(out)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 860, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Import from Calibre')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          {!isTauriHost() ? (
            <p className="hint">{t('Calibre import works in the desktop app.')}</p>
          ) : (
            <>
              <p className="hint" style={{ marginTop: 0 }}>{t('Pick the folder of your Calibre library (the one with metadata.db). It is only read, never changed. Authors, series and number, tags, rating, description, ISBN and covers come along; a "pages" or "read" column you made in Calibre is used too.')}</p>
              <div className="importer-summary" style={{ marginTop: 4 }}>
                <input type="text" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder={t('e.g. D:\\Calibre Library')} style={{ flex: 1, minWidth: 260 }} />
                <button type="button" className="secondary-btn" onClick={() => void pick()}>{t('Browse…')}</button>
                <button type="button" className="secondary-btn" disabled={!!busy || !folder.trim()} onClick={() => void read()}>{busy ?? t('Read library')}</button>
              </div>
            </>
          )}
          {error && <p className="save-files-error">{error}</p>}
          {books.length > 0 && (
            <>
              <div className="importer-summary">
                <span>{t('{rows} books found', { rows: books.length })}</span>
                <span className="importer-new">{t('{rows} new', { rows: books.length - dupeCount })}</span>
                <span className="importer-dupe">{t('{dupeCount} already in library', { dupeCount })}</span>
                <div className="importer-select-actions">
                  <button type="button" onClick={() => setSelected(new Set(books.filter((b) => !isDupe(b)).map((b) => b.id)))}>{t('Select new only')}</button>
                  <button type="button" onClick={() => setSelected(new Set())}>{t('Select none')}</button>
                </div>
              </div>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}></th>
                      <th>{t('Title')}</th>
                      <th>{t('Authors')}</th>
                      <th style={{ width: 60 }}>{t('Year')}</th>
                      <th style={{ width: 90 }}>{t('Formats')}</th>
                      <th style={{ width: 60 }}>{t('Cover')}</th>
                      <th style={{ width: 90 }}>{t('In lib')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((b) => {
                      const dupe = isDupe(b)
                      return (
                        <tr key={b.id} className={dupe ? 'dupe' : ''}>
                          <td><input type="checkbox" checked={selected.has(b.id)} onChange={() => toggle(b.id)} /></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.title}</div>
                            {b.series && <div className="hint" style={{ margin: 0, fontSize: 11 }}>{b.series}{b.seriesIndex != null ? ` #${b.seriesIndex}` : ''}</div>}
                          </td>
                          <td>{b.authors.join(', ') || '—'}</td>
                          <td>{b.year ?? '—'}</td>
                          <td>{b.formats.join(', ') || '—'}</td>
                          <td>{b.cover ? t('Yes') : '—'}</td>
                          <td>{dupe ? <span className="importer-badge dupe">{t('In lib')}</span> : <span className="importer-badge new">{t('New')}</span>}</td>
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
            <button type="button" className="primary-btn" disabled={selected.size === 0 || !!busy} onClick={() => void handleImport()}>
              {busy ?? plural(selected.size, 'Import {n} book', 'Import {n} books')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
