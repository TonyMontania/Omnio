// Editor for a game's sub-entries that carry their own cover and status:
// bundled games (Metal Gear Solid HD Collection → MGS2 + MGS3) and DLC /
// expansions. The parent Item carries the shared metadata.

import { useRef, useState } from 'react'
import type { BundleGame, GameStatus } from '../../types'
import { assetSrc, GAME_STATUS_OPTIONS } from '../../types'
import { pickImageToDataUrl, assetBasename } from '../../utils/files'
import { t } from '../../i18n'

export default function BundleGamesEditor({
  enabled, onToggle, entries, onChange, onRequestSgdb,
  question = t('Is this a bundle / collection?'),
  placeholder = t('Game inside the bundle (e.g. Metal Gear Solid 2)'),
  assetKind = 'bundle',
}: {
  enabled: boolean
  onToggle: (v: boolean) => void
  entries: BundleGame[]
  onChange: (next: BundleGame[]) => void
  onRequestSgdb?: (entryId: string, title: string) => void
  question?: string
  placeholder?: string
  /** Asset folder the covers go to (games/bundle/, games/dlc/). */
  assetKind?: 'bundle' | 'dlc'
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const name = draft.trim()
    if (!name) return
    onChange([...entries, { id: crypto.randomUUID(), name, status: 'backlog' }])
    setDraft('')
  }
  const patch = (id: string, p: Partial<BundleGame>) =>
    onChange(entries.map((e) => (e.id === id ? { ...e, ...p } : e)))
  const remove = (id: string) => onChange(entries.filter((e) => e.id !== id))

  return (
    <div className="field-group">
      <label>{question}</label>
      <div className="yesno">
        <button type="button" className={enabled ? 'pill active' : 'pill'} onClick={() => onToggle(true)}>{t('Yes')}</button>
        <button type="button" className={!enabled ? 'pill active' : 'pill'} onClick={() => onToggle(false)}>{t('No')}</button>
      </div>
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
                <BundleRow key={e.id} entry={e} assetKind={assetKind} onPatch={(p) => patch(e.id, p)} onRemove={() => remove(e.id)} onRequestSgdb={onRequestSgdb} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function BundleRow({ entry, assetKind, onPatch, onRemove, onRequestSgdb }: {
  entry: BundleGame
  assetKind: 'bundle' | 'dlc'
  onPatch: (patch: Partial<BundleGame>) => void
  onRemove: () => void
  onRequestSgdb?: (entryId: string, title: string) => void
}) {
  const fileInput = useRef<HTMLInputElement>(null)

  const uploadCover = pickImageToDataUrl(async (dataUrl) => {
    // Sub-covers live under games/bundle/ or games/dlc/, named "{entry
    // name} cover.ext" so they read as one file per entry (rather than
    // being disambiguated against the parent game's title).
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
          <select
            value={entry.status}
            onChange={(e) => onPatch({ status: e.target.value as GameStatus })}
          >
            {GAME_STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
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
