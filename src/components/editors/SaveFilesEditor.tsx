// Save file backup for a Game. Users upload arbitrary files (.sav, .dat,
// .zip, whatever) that end up in the game's own saves folder
// (asset_layout.rs: assets/<Library>/<title>/<Saves>/).
// Uploads accumulate over time — the note per entry ("post-final boss",
// "NG+") is what makes many saves for the same game readable.

import { useRef, useState } from 'react'
import type { SaveFile } from '../../types'
import { formatBytes, formatDateTime } from '../../utils/format'
import { t } from '../../i18n'
import { baseName, dropZoneRef, nativeDropActive, pickFilesNatively } from '../../utils/nativeDrop'

type Props = {
  gameTitle: string
  categoryId: string
  saveFiles: SaveFile[]
  onChange: (next: SaveFile[]) => void
}

export default function SaveFilesEditor({ gameTitle, categoryId, saveFiles, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const uploadFiles = async (files: FileList | File[]) => {
    if (!gameTitle.trim()) {
      setError(t('Give the game a title before adding save files.'))
      return
    }
    setError(null)
    setBusy(true)
    const added: SaveFile[] = []
    try {
      for (const file of Array.from(files)) {
        const buf = await file.arrayBuffer()
        const res = await window.ipcRenderer.invoke(
          'asset-blob:save',
          'saves',
          categoryId,
          gameTitle.trim(),
          file.name,
          new Uint8Array(buf),
        ) as { ok: boolean; entry?: SaveFile; error?: string }
        if (res.ok && res.entry) {
          added.push(res.entry)
        } else {
          setError(res.error ?? t('Failed to save {name}', { name: file.name }))
        }
      }
      if (added.length > 0) {
        // Newest first — matches the sort order used everywhere the list is shown.
        onChange([...added, ...saveFiles])
      }
    } finally {
      setBusy(false)
    }
  }

  // Desktop: dropped or natively picked files are copied from their path,
  // so archives (.zip, .7z, .rar) and large saves work too.
  const uploadPaths = async (paths: string[]) => {
    if (!gameTitle.trim()) {
      setError(t('Give the game a title before adding save files.'))
      return
    }
    setError(null)
    setBusy(true)
    const added: SaveFile[] = []
    try {
      for (const path of paths) {
        const res = await window.ipcRenderer.invoke('asset-blob:save-from-path', 'saves', categoryId, gameTitle.trim(), path) as { ok: boolean; entry?: SaveFile; error?: string }
        if (res.ok && res.entry) added.push(res.entry)
        else setError(t('Couldn\'t add {name}: {error}', { name: baseName(path), error: res.error ?? '' }))
      }
      if (added.length > 0) onChange([...added, ...saveFiles])
    } finally {
      setBusy(false)
    }
  }
  const pick = async () => {
    const paths = await pickFilesNatively(t('Choose save files'))
    if (paths === null) inputRef.current?.click()
    else if (paths.length > 0) void uploadPaths(paths)
  }

  const handleDelete = async (entry: SaveFile) => {
    const ok = await window.ipcRenderer.invoke('asset-blob:delete', entry.path) as boolean
    if (ok) onChange(saveFiles.filter((s) => s.id !== entry.id))
  }

  const handleOpenFolder = async (entry: SaveFile) => {
    await window.ipcRenderer.invoke('asset-blob:reveal', entry.path)
  }

  const handleNoteChange = (id: string, note: string) => {
    onChange(saveFiles.map((s) => (s.id === id ? { ...s, note: note || undefined } : s)))
  }

  return (
    <div className="field-group">
      <label>{t('Save files')}</label>
      <div
        ref={dropZoneRef(uploadPaths)}
        className={dragOver ? 'save-files-dropzone dragover' : 'save-files-dropzone'}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault(); setDragOver(false)
          if (!nativeDropActive() && e.dataTransfer.files.length > 0) uploadFiles(e.dataTransfer.files)
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) uploadFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <button type="button" className="save-files-add" onClick={pick} disabled={busy}>
          {busy ? t('Uploading…') : t('+ Add save file(s)')}
        </button>
        <span className="save-files-hint">{t('Any extension · drag files here · multiple accepted')}</span>
      </div>
      {error && <p className="save-files-error">{error}</p>}
      {saveFiles.length > 0 && (
        <ul className="save-files-list">
          {saveFiles.map((entry) => (
            <li key={entry.id} className="save-files-row">
              <div className="save-files-meta">
                <span className="save-files-name" title={entry.filename}>{entry.filename}</span>
                <span className="save-files-sub">
                  {formatBytes(entry.size)} · {formatDateTime(entry.addedAt)}
                </span>
              </div>
              <input
                className="save-files-note"
                placeholder={t('Note (post-final boss, NG+, all collectibles…)')}
                value={entry.note ?? ''}
                onChange={(e) => handleNoteChange(entry.id, e.target.value)}
              />
              <div className="save-files-actions">
                <button type="button" onClick={() => handleOpenFolder(entry)} title={t('Open folder in file manager')}>{t('Open folder')}</button>
                <button type="button" className="save-files-delete" onClick={() => handleDelete(entry)} title={t('Delete')}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
