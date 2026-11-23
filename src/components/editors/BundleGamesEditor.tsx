// Editor for a game's sub-entries that carry their own cover: bundled
// games (Metal Gear Solid HD Collection → MGS2 + MGS3), DLC / expansions
// (both with a status) and editions (Standard, Deluxe, GOTY…, cover
// only). The parent Item carries the shared metadata.

import { useRef, useState } from 'react'
import type { GameStatus } from '../../types'
import { assetSrc, GAME_STATUS_OPTIONS } from '../../types'
import { pickImageToDataUrl, assetBasename } from '../../utils/files'
import { t } from '../../i18n'

/** What every sub-entry has; bundles and DLC add a status. */
export interface SubEntry {
  id: string
  name: string
  cover?: string
  status?: GameStatus
}

export default function BundleGamesEditor<T extends SubEntry>({
  enabled = true, onToggle, entries, onChange, onRequestSgdb,
  question = t('Is this a bundle / collection?'),
  placeholder = t('Game inside the bundle (e.g. Metal Gear Solid 2)'),
  assetKind = 'bundle',
  showStatus = true,
}: {
  enabled?: boolean
  /** Without it the list is always open (no yes / no question). */
  onToggle?: (v: boolean) => void
  entries: T[]
  onChange: (next: T[]) => void
  onRequestSgdb?: (entryId: string, title: string) => void
  question?: string
  placeholder?: string
  /** Kind of file the covers are (asset_layout.rs folders). */
  assetKind?: 'bundle' | 'dlc' | 'editions'
  showStatus?: boolean
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const name = draft.trim()
    if (!name) return
    onChange([...entries, { id: crypto.randomUUID(), name, ...(showStatus ? { status: 'backlog' } : {}) } as T])
    setDraft('')
  }
  const patch = (id: string, p: Partial<SubEntry>) =>
    onChange(entries.map((e) => (e.id === id ? { ...e, ...p } : e)))
  const remove = (id: string) => onChange(entries.filter((e) => e.id !== id))

  return (
    <div className="field-group">
      {onToggle && (
        <>
          <label>{question}</label>
          <div className="yesno">
            <button type="button" className={enabled ? 'pill active' : 'pill'} onClick={() => onToggle(true)}>{t('Yes')}</button>
            <button type="button" className={!enabled ? 'pill active' : 'pill'} onClick={() => onToggle(false)}>{t('No')}</button>
          </div>
        </>
      )}
      {enabled && (
        <div className="bundle-list">
          <div className="tag-list-input">
            <input
              placeholder={placeholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
            />
            <button type="button" onClick={add}>{t('Add')}</button>
          </div>
          {entries.length > 0 && (
            <div className="bundle-rows">
              {entries.map((e) => (
                <BundleRow key={e.id} entry={e} assetKind={assetKind} showStatus={showStatus} onPatch={(p) => patch(e.id, p)} onRemove={() => remove(e.id)} onRequestSgdb={onRequestSgdb} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function BundleRow({ entry, assetKind, showStatus, onPatch, onRemove, onRequestSgdb }: {
  entry: SubEntry
  assetKind: 'bundle' | 'dlc' | 'editions'
  showStatus: boolean
  onPatch: (patch: Partial<SubEntry>) => void
  onRemove: () => void
  onRequestSgdb?: (entryId: string, title: string) => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)

  const uploadCover = pickImageToDataUrl(async (dataUrl) => {
    // Saved to a staging folder; the next save moves it into the game's
    // own folder for this kind (asset_layout.rs).
    const rel = await window.ipcRenderer.invoke('image:save', 'videojuegos', assetKind, dataUrl, assetBasename(entry.name, 'cover'))
    if (rel) onPatch({ cover: rel })
  })

  const cover = assetSrc(entry.cover)
  return (
    <div className="bundle-row">
      <div className="bundle-thumb">
        {cover
          ? <img src={cover} alt="" />
          : <span className="bundle-fallback">{entry.name.charAt(0).toUpperCase()}</span>}
      </div>
      <div className="bundle-body">
        <input
          className="bundle-name"
          value={entry.name}
          onChange={(e) => onPatch({ name: e.target.value })}
          placeholder={t('Title')}
        />
        <div className="bundle-controls">
          {showStatus && (
            <select
              value={entry.status ?? 'backlog'}
              onChange={(e) => onPatch({ status: e.target.value as GameStatus })}
            >
              {GAME_STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          )}
          <button type="button" className="upload-btn" onClick={() => fileInput.current?.click()}>
            {entry.cover ? t('Change cover') : t('Upload cover')}
          </button>
          {onRequestSgdb && (
            <button type="button" className="upload-btn" onClick={() => onRequestSgdb(entry.id, entry.name)} title={t('Fetch from SteamGridDB')}>{t('↗ SteamGridDB')}</button>
          )}
          {entry.cover && (
            <button type="button" className="upload-btn clear" onClick={() => onPatch({ cover: undefined })}>{t('Clear')}</button>
          )}
          <input type="file" accept="image/*" ref={fileInput} style={{ display: 'none' }} onChange={uploadCover} />
        </div>
      </div>
      <button type="button" className="bundle-remove" onClick={onRemove} title={t('Remove')}>✕</button>
    </div>
  )
}
