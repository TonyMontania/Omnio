// Apple Music library → Music albums, with their tracklist, year, genres,
// album rating and whether you've played them. See
// utils/appleMusicImport.ts for the two files it reads.

import { useMemo, useState } from 'react'
import type { Item } from './types'
import { plural, t } from './i18n'
import { groupAlbums, readAppleLibrary, type AppleAlbum } from './utils/appleMusicImport'

interface Props {
  existingItems: Item[]
  onImport: (items: Item[]) => void
  onClose: () => void
}

const keyOf = (title: string, artist: string) => `${artist.trim().toLowerCase()}::${title.trim().toLowerCase()}`

export default function AppleMusicImporter({ existingItems, onImport, onClose }: Props) {
  const [albums, setAlbums] = useState<AppleAlbum[]>([])
  const [fileName, setFileName] = useState('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const inLibrary = useMemo(() => new Set(existingItems.filter((i) => i.categoryId === 'musica').map((i) => keyOf(i.title, i.artist ?? ''))), [existingItems])
  const isDupe = (a: AppleAlbum) => inLibrary.has(keyOf(a.title, a.artist))
  const dupeCount = albums.filter(isDupe).length

  const handleFile = async (file: File) => {
    setError(null)
    try {
      const found = groupAlbums(readAppleLibrary(await file.text()))
      if (found.length === 0) { setError(t('No albums found in this file.')); return }
      setAlbums(found)
      setFileName(file.name)
      setSelected(new Set(found.filter((a) => !inLibrary.has(keyOf(a.title, a.artist))).map((a) => a.key)))
    } catch {
      setError(t('This file is not an Apple Music library. Pick Library.xml or Apple Music Library Tracks.json.'))
    }
  }

  const toggle = (k: string) => setSelected((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n })

  const handleImport = () => {
    const now = Date.now()
    const out: Item[] = albums.filter((a) => selected.has(a.key)).map((a) => ({
      id: crypto.randomUUID(),
      categoryId: 'musica',
      title: a.title,
      artist: a.artist || undefined,
      createdAt: now,
      musicType: 'album',
      releaseYear: a.year,
      genres: a.genres.length ? a.genres : undefined,
      rating: a.rating,
      consumed: a.plays > 0 || undefined,
      hasTracks: a.tracks.length > 0,
      tracks: a.tracks.length ? a.tracks : undefined,
    }) as Item)
    if (out.length > 0) onImport(out)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel letterboxd-importer" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820, width: '94vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{t('Import from Apple Music')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>
            {t('In the Music app or iTunes choose File → Library → Export Library and pick the')}{' '}<code>Library.xml</code>{' '}{t('it saves. Or request your data at')}{' '}<code>privacy.apple.com</code>{' '}{t('and pick')}{' '}<code>Apple Music Library Tracks.json</code>{' '}{t('from the Apple Media Services folder. Songs are grouped into albums with their tracklist; videos and podcasts are left out.')}
          </p>
          <div className="importer-dropzone">
            <input type="file" accept=".xml,.json" style={{ display: 'none' }} id="apple-music-file"
              onChange={(e) => { if (e.target.files?.[0]) void handleFile(e.target.files[0]); e.target.value = '' }} />
            <label htmlFor="apple-music-file" className="importer-file-btn">
              {albums.length > 0 ? t('Pick different file') : t('+ Pick your library file')}
            </label>
            {fileName && <span className="importer-file-list">{fileName}</span>}
          </div>
          {error && <p className="save-files-error">{error}</p>}
          {albums.length > 0 && (
            <>
              <div className="importer-summary">
                <span>{t('{rows} albums found', { rows: albums.length })}</span>
                <span className="importer-new">{t('{rows} new', { rows: albums.length - dupeCount })}</span>
                <span className="importer-dupe">{t('{dupeCount} already in library', { dupeCount })}</span>
                <div className="importer-select-actions">
                  <button type="button" onClick={() => setSelected(new Set(albums.filter((a) => !isDupe(a)).map((a) => a.key)))}>{t('Select new only')}</button>
                  <button type="button" onClick={() => setSelected(new Set())}>{t('Select none')}</button>
                </div>
              </div>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}></th>
                      <th>{t('Album')}</th>
                      <th>{t('Artist')}</th>
                      <th style={{ width: 60 }}>{t('Year')}</th>
                      <th style={{ width: 60 }}>{t('Tracks')}</th>
                      <th style={{ width: 70 }}>{t('Plays')}</th>
                      <th style={{ width: 90 }}>{t('In lib')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {albums.map((a) => {
                      const dupe = isDupe(a)
                      return (
                        <tr key={a.key} className={dupe ? 'dupe' : ''}>
                          <td><input type="checkbox" checked={selected.has(a.key)} disabled={dupe} onChange={() => toggle(a.key)} /></td>
                          <td>{a.title}</td>
                          <td>{a.artist || '—'}</td>
                          <td>{a.year ?? '—'}</td>
                          <td>{a.tracks.length}</td>
                          <td><span style={{ color: 'var(--accent)', fontWeight: 600 }}>{a.plays}</span></td>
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
        {albums.length > 0 && (
          <div className="modal-footer">
            <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
            <button type="button" className="primary-btn" disabled={selected.size === 0} onClick={handleImport}>
              {plural(selected.size, 'Import {n} album', 'Import {n} albums')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
