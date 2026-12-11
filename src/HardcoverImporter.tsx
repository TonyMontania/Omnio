// Your Hardcover library → Books library: reading status, rating, dates,
// review and private notes, with each book's details, series and cover.

import { useMemo, useState } from 'react'
import type { BookStatus, Item } from './types'
import { plural, t } from './i18n'
import { isTauriHost } from './utils/ipc-shim'
import { myLibrary, type HcLibraryBook } from './utils/hardcover'

interface Props {
  existingItems: Item[]
  token?: string
  onImport: (items: Item[]) => void
  onClose: () => void
}

const STATUS_LABEL: Record<BookStatus, string> = {
  plan_to_read: 'Want to read', reading: 'Reading', completed: 'Read', paused: 'Paused', dropped: 'Did not finish',
}

const norm = (s: string) => s.trim().toLowerCase()

export default function HardcoverImporter({ existingItems, token, onImport, onClose }: Props) {
  const [books, setBooks] = useState<HcLibraryBook[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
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
  const isDupe = (b: HcLibraryBook) => inLibrary.has(norm(b.patch.title ?? '')) || (!!b.patch.isbn && inLibrary.has(b.patch.isbn))
  const dupeCount = books.filter(isDupe).length

  const load = async () => {
    setBusy(true); setError(null)
    try {
      const found = await myLibrary(token ?? '')
      setBooks(found)
      setSelected(new Set(found.filter((b) => !isDupe(b)).map((b) => b.key)))
      if (found.length === 0) setError(t('Your Hardcover library is empty.'))
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setBusy(false)
    }
  }

  const toggle = (k: string) => setSelected((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })

  const handleImport = () => {
    const now = Date.now()
    const out = books.filter((b) => selected.has(b.key)).map((b) => ({
      ...b.patch,
      id: crypto.randomUUID(),
      categoryId: 'libros',
      title: b.patch.title!,
      cover: b.cover,
      createdAt: b.addedAt ? Date.parse(b.addedAt) || now : now,
      bookStatus: b.status,
      consumed: b.status === 'completed',
      rating: b.rating,
      startDate: b.startedAt,
      finishedAt: b.finishedAt,
      bookReview: b.review,
      notes: b.notes,
    }) as Item)
    if (out.length > 0) onImport(out)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820, width: '94vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{t('Import from Hardcover')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          {!isTauriHost() ? (
            <p className="hint">{t('Hardcover import works in the desktop app.')}</p>
          ) : !token?.trim() ? (
            <p className="hint">{t('Add your Hardcover token in Settings → Integrations first.')}</p>
          ) : (
            <>
              <p className="hint" style={{ marginTop: 0 }}>{t('Brings every book on your Hardcover shelves with its status, rating, dates, review and private notes. Ignored books are left out. Covers stay as links until you fetch them again.')}</p>
              <div className="importer-summary" style={{ marginTop: 4 }}>
                <button type="button" className="primary-btn" disabled={busy} onClick={() => void load()}>
                  {busy ? t('Reading your library…') : books.length ? t('Read again') : t('Read my library')}
                </button>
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
                  <button type="button" onClick={() => setSelected(new Set(books.filter((b) => !isDupe(b)).map((b) => b.key)))}>{t('Select new only')}</button>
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
                      <th style={{ width: 110 }}>{t('Status')}</th>
                      <th style={{ width: 60 }}>{t('Rating')}</th>
                      <th style={{ width: 90 }}>{t('In lib')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {books.map((b) => {
                      const dupe = isDupe(b)
                      return (
                        <tr key={b.key} className={dupe ? 'dupe' : ''}>
                          <td><input type="checkbox" checked={selected.has(b.key)} onChange={() => toggle(b.key)} /></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{b.patch.title}</div>
                            {b.patch.saga && <div className="hint" style={{ margin: 0, fontSize: 11 }}>{b.patch.sagaIndex ? `${b.patch.saga} #${b.patch.sagaIndex}` : b.patch.saga}</div>}
                          </td>
                          <td>{b.patch.authors?.join(', ') ?? '—'}</td>
                          <td>{t(STATUS_LABEL[b.status])}</td>
                          <td>{b.rating ?? '—'}</td>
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
            <button type="button" className="primary-btn" disabled={selected.size === 0} onClick={handleImport}>
              {plural(selected.size, 'Import {n} book', 'Import {n} books')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
