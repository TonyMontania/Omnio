// Shared dialog for importing a PC launcher's library (GOG Galaxy 2,
// Playnite): read it, pick the games, add them to Games. Games already
// in the library start unticked.

import { useMemo, useState, type ReactNode } from 'react'
import type { AnyItem, Item } from './types'
import { plural, t } from './i18n'
import { isTauriHost } from './utils/ipc-shim'
import { findExistingGame, hoursLabel, launcherGameToItem, storeLabels, type LauncherGame } from './utils/launcherImport'

interface Props {
  title: string
  intro: ReactNode
  /** Desktop: reads the library from disk; `path` is empty for the default location. Throws a message to show. */
  load?: (path: string) => Promise<LauncherGame[]>
  /** Placeholder for the optional file path. */
  pathPlaceholder?: string
  /** Instead of `load`: the player picks an exported file. */
  file?: { accept: string; parse: (text: string) => LauncherGame[] }
  existingItems: AnyItem[]
  onImport: (items: Item[]) => void
  onClose: () => void
}

export default function LauncherImporter({ title, intro, pathPlaceholder, load, file, existingItems, onImport, onClose }: Props) {
  const [path, setPath] = useState('')
  const [games, setGames] = useState<LauncherGame[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState('')
  const desktop = isTauriHost()

  const matches = useMemo(() => {
    const m = new Map<string, AnyItem | undefined>()
    for (const g of games) m.set(g.key, findExistingGame(existingItems, g.title))
    return m
  }, [games, existingItems])
  const dupeCount = games.reduce((n, g) => (matches.get(g.key) ? n + 1 : n), 0)

  const read = (source: () => Promise<LauncherGame[]>) => async () => {
    setBusy(true); setError(null)
    try {
      const list = [...await source()].sort((a, b) => a.title.localeCompare(b.title))
      if (list.length === 0) { setError(t('No games found in that library.')); return }
      setGames(list)
      setSelected(new Set(list.filter((g) => !findExistingGame(existingItems, g.title)).map((g) => g.key)))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const toggle = (k: string) => setSelected((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })

  const doImport = () => {
    const now = Date.now()
    const out = games.filter((g) => selected.has(g.key)).map((g) => launcherGameToItem(g, now))
    if (out.length > 0) onImport(out)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel letterboxd-importer" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820, width: '94vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>{intro}</p>
          {file
            ? (
              <div className="importer-dropzone">
                <input type="file" accept={file.accept} style={{ display: 'none' }} id="launcher-import-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    e.target.value = ''
                    if (!f) return
                    setFileName(f.name)
                    void read(async () => file.parse(await f.text()))()
                  }} />
                <label htmlFor="launcher-import-file" className="importer-file-btn">
                  {games.length > 0 ? t('Pick different file') : t('+ Pick CSV')}
                </label>
                {fileName && <span className="importer-file-list">{fileName}</span>}
              </div>
            )
            : !desktop || !load
            ? <p className="hint">{t('This import reads files on your computer, so it works in the desktop app.')}</p>
            : (
              <div className="fetch-search-row">
                <input
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') void read(() => load(path.trim()))() }}
                  placeholder={pathPlaceholder}
                  aria-label={t('Library file (optional)')}
                />
                <button type="button" className="secondary-btn" onClick={read(() => load(path.trim()))} disabled={busy}>
                  {busy ? t('Reading…') : games.length > 0 ? t('Read again') : t('Read library')}
                </button>
              </div>
            )}
          {error && <p className="save-files-error">{error}</p>}
          {games.length > 0 && (
            <>
              <div className="importer-summary">
                <span>{t('{rows} games found', { rows: games.length })}</span>
                <span className="importer-new">{t('{rows} new', { rows: games.length - dupeCount })}</span>
                <span className="importer-dupe">{t('{dupeCount} already in library', { dupeCount })}</span>
                <div className="importer-select-actions">
                  <button type="button" onClick={() => setSelected(new Set(games.filter((g) => !matches.get(g.key)).map((g) => g.key)))}>{t('Select new only')}</button>
                  <button type="button" onClick={() => setSelected(new Set(games.map((g) => g.key)))}>{t('Select all')}</button>
                  <button type="button" onClick={() => setSelected(new Set())}>{t('Select none')}</button>
                </div>
              </div>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead><tr><th style={{ width: 32 }}></th><th>{t('Title')}</th><th style={{ width: 160 }}>{t('Stores')}</th><th style={{ width: 60 }}>{t('Hours')}</th><th style={{ width: 90 }}>{t('In lib')}</th></tr></thead>
                  <tbody>
                    {games.map((g) => {
                      const dupe = matches.get(g.key)
                      return (
                        <tr key={g.key} className={dupe ? 'dupe' : ''}>
                          <td><input type="checkbox" checked={selected.has(g.key)} onChange={() => toggle(g.key)} aria-label={g.title} /></td>
                          <td>{g.title}</td>
                          <td>{storeLabels(g).join(', ') || '—'}</td>
                          <td>{hoursLabel(g.minutes) ?? '—'}</td>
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
        {games.length > 0 && (
          <div className="modal-footer">
            <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
            <button type="button" className="primary-btn" disabled={selected.size === 0} onClick={doImport}>
              {plural(selected.size, 'Import {n} game', 'Import {n} games')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
