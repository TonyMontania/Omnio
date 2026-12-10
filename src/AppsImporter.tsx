// Import the library of another tracker app from its file: Yamtrack's CSV,
// a Tonkatsu Box collection (.xcollx / .xcoll) or a Mihon / Tachiyomi
// backup (.tachibk). The file's kind is told by its name and content; the
// reading lives in utils/appImports and utils/tachibkImport.

import { useMemo, useState } from 'react'
import type { AnyItem } from './types'
import { CATEGORIES } from './categories'
import { isTonkatsuCollection, isYamtrackCsv, readTonkatsu, readYamtrack, type AppImport } from './utils/appImports'
import { isTachibk, readTachibk, unzipBackup } from './utils/tachibkImport'
import { plural, t } from './i18n'

interface Props {
  existingItems: AnyItem[]
  onImport: (items: AnyItem[]) => void
  onClose: () => void
}

export default function AppsImporter({ existingItems, onImport, onClose }: Props) {
  const [result, setResult] = useState<(AppImport & { app: string; light: boolean }) | null>(null)
  const [error, setError] = useState('')
  const [filename, setFilename] = useState('')
  const [skipExisting, setSkipExisting] = useState(true)

  const existing = useMemo(() => new Set(existingItems.map((i) => `${i.categoryId}::${i.title.trim().toLowerCase()}`)), [existingItems])

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('')
    setResult(null)
    const f = e.target.files?.[0]
    if (!f) return
    setFilename(f.name)
    const raw = new Uint8Array(await f.arrayBuffer())
    if (isTachibk(f.name, raw)) {
      try {
        setResult({ ...readTachibk(await unzipBackup(raw)), app: 'Mihon / Tachiyomi', light: false })
      } catch {
        setError(t('This Mihon or Tachiyomi backup couldn\'t be read.'))
      }
      return
    }
    const text = new TextDecoder().decode(raw)
    if (isYamtrackCsv(text)) {
      setResult({ ...readYamtrack(text), app: 'Yamtrack', light: false })
      return
    }
    let data: unknown
    try { data = JSON.parse(text) } catch { data = null }
    if (isTonkatsuCollection(data)) {
      setResult({ ...readTonkatsu(data), app: 'Tonkatsu Box', light: (data as { format?: string }).format === 'light' })
      return
    }
    setError(t('This isn\'t a Yamtrack CSV, a Tonkatsu Box collection or a Mihon backup.'))
  }

  const toImport = useMemo(() => {
    if (!result) return []
    return skipExisting ? result.items.filter((i) => !existing.has(`${i.categoryId}::${i.title.trim().toLowerCase()}`)) : result.items
  }, [result, skipExisting, existing])

  const byLibrary = CATEGORIES
    .map((c) => ({ label: c.label, n: toImport.filter((i) => i.categoryId === c.id).length }))
    .filter((x) => x.n > 0)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel fetch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Import from Yamtrack, Tonkatsu Box or Mihon')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>
            {t('Yamtrack: its CSV export. Tonkatsu Box: a collection exported as full (.xcollx), with your personal data if you want statuses, ratings and notes.')}
            {' '}{t('Mihon or Tachiyomi: a backup (.tachibk) from More → Backup and restore; your library comes with its categories as tags and how far you read.')}
          </p>
          <label className="upload-btn" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
            {filename ? t('Selected: {filename}', { filename }) : t('Choose file…')}
            <input type="file" accept=".csv,.xcoll,.xcollx,.json,.tachibk,.gz" style={{ display: 'none' }} onChange={pick} />
          </label>
          {error && <p className="hint" style={{ color: 'var(--danger)' }}>{error}</p>}
          {result && (
            <>
              <div className="mal-import-summary">
                <div><strong>{result.items.length}</strong>{' '}{t('titles from {app}', { app: result.app })}</div>
                {byLibrary.map((x) => <div key={x.label}><span>{x.n}</span> {x.label}</div>)}
              </div>
              {result.unnamed > 0 && (
                <p className="hint">
                  {plural(result.unnamed, '{n} title is only named by its id in the file and was left out.', '{n} titles are only named by their id in the file and were left out.')}
                  {result.light && <>{' '}{t('Export the collection as full (.xcollx) to bring them.')}</>}
                </p>
              )}
              {result.skipped > 0 && <p className="hint">{plural(result.skipped, '{n} item has no library in Omnio yet.', '{n} items have no library in Omnio yet.')}</p>}
              <label className="mal-skip">
                <input type="checkbox" checked={skipExisting} onChange={(e) => setSkipExisting(e.target.checked)} />
                {t('Skip titles that already exist in your library (case-insensitive match)')}
              </label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" className="secondary-btn" onClick={onClose}>{t('Cancel')}</button>
                <button type="button" className="primary-btn" disabled={toImport.length === 0} onClick={() => { onImport(toImport); onClose() }}>
                  {plural(toImport.length, 'Import {n} title', 'Import {n} titles')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
