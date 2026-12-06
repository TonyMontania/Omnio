// Screenshots gallery for a Game. Same on-disk pattern as save files —
// files land in the game's own screenshots folder (asset_layout.rs). Editor
// shows thumbnails with per-image caption + delete; detail modal renders
// them read-only as a grid.

import { useRef, useState } from 'react'
import type { Screenshot } from '../../types'
import { assetSrc } from '../../types'
import ImageLightbox from '../ImageLightbox'
import { plural, t } from '../../i18n'
import { baseName, dropZoneRef, nativeDropActive, pickFilesNatively } from '../../utils/nativeDrop'
import { isTauriHost } from '../../utils/ipc-shim'
import { importSteamShots, listSteamShots, newShots } from '../../utils/steamScreenshots'

type Props = {
  gameTitle: string
  categoryId: string
  screenshots: Screenshot[]
  onChange: (next: Screenshot[]) => void
  /** Offers to bring in the screenshots Steam took of this game. */
  steamAppId?: string | null
}

export default function ScreenshotsGallery({ gameTitle, categoryId, screenshots, onChange, steamAppId }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)

  // Desktop: dropped or natively picked images are copied from their path.
  const uploadPaths = async (paths: string[]) => {
    if (!gameTitle.trim()) { setError(t('Give the game a title before adding screenshots.')); return }
    const images = paths.filter((p) => /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(p))
    if (images.length === 0) return
    setError(null)
    setBusy(true)
    const added: Screenshot[] = []
    try {
      for (const path of images) {
        const res = await window.ipcRenderer.invoke('asset-blob:save-from-path', 'screenshots', categoryId, gameTitle.trim(), path) as { ok: boolean; entry?: Screenshot; error?: string }
        if (res.ok && res.entry) added.push(res.entry)
        else setError(t('Couldn\'t add {name}: {error}', { name: baseName(path), error: res.error ?? '' }))
      }
      if (added.length > 0) onChange([...added, ...screenshots])
    } finally {
      setBusy(false)
    }
  }
  const pick = async () => {
    const paths = await pickFilesNatively(t('Choose screenshots'))
    if (paths === null) inputRef.current?.click()
    else if (paths.length > 0) void uploadPaths(paths)
  }

  const upload = async (files: FileList | File[]) => {
    if (!gameTitle.trim()) { setError(t('Give the game a title before adding screenshots.')); return }
    setError(null)
    setBusy(true)
    const added: Screenshot[] = []
    try {
      for (const f of Array.from(files)) {
        if (!/^image\//.test(f.type)) continue
        const buf = await f.arrayBuffer()
        const res = await window.ipcRenderer.invoke(
          'asset-blob:save',
          'screenshots',
          categoryId,
          gameTitle.trim(),
          f.name,
          new Uint8Array(buf),
        ) as { ok: boolean; entry?: Screenshot; error?: string }
        if (res.ok && res.entry) added.push(res.entry)
        else setError(res.error ?? t('Failed to save {name}', { name: f.name }))
      }
      if (added.length > 0) onChange([...added, ...screenshots])
    } finally {
      setBusy(false)
    }
  }

  const [steamNote, setSteamNote] = useState('')
  const fromSteam = async () => {
    if (!steamAppId) return
    if (!gameTitle.trim()) { setError(t('Give the game a title before adding screenshots.')); return }
    setBusy(true); setError(null); setSteamNote('')
    try {
      const fresh = newShots(await listSteamShots(steamAppId), screenshots)
      if (fresh.length === 0) { setSteamNote(t('No new Steam screenshots for this game.')); return }
      const { added, failed } = await importSteamShots(fresh, categoryId, gameTitle.trim())
      if (added.length > 0) onChange([...added, ...screenshots])
      setSteamNote(plural(added.length, '{n} screenshot brought in from Steam.', '{n} screenshots brought in from Steam.')
        + (failed > 0 ? ' ' + plural(failed, "{n} file couldn't be copied.", "{n} files couldn't be copied.") : ''))
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg === 'no-steam' ? t("Steam wasn't found on this computer.") : msg)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (entry: Screenshot) => {
    const ok = await window.ipcRenderer.invoke('asset-blob:delete', entry.path) as boolean
    if (ok) onChange(screenshots.filter((s) => s.id !== entry.id))
  }

  const setCaption = (id: string, caption: string) => {
    onChange(screenshots.map((s) => (s.id === id ? { ...s, caption: caption || undefined } : s)))
  }

  return (
    <div className="field-group">
      <label>{t('Screenshots')}</label>
      <div
        ref={dropZoneRef(uploadPaths)}
        className={dragOver ? 'screenshots-drop dragover' : 'screenshots-drop'}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault(); setDragOver(false)
          if (!nativeDropActive() && e.dataTransfer.files.length > 0) upload(e.dataTransfer.files)
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) upload(e.target.files)
            e.target.value = ''
          }}
        />
        <button type="button" className="save-files-add" onClick={pick} disabled={busy}>
          {busy ? t('Uploading…') : t('+ Add screenshots')}
        </button>
        <span className="save-files-hint">{t('Drag images here · multiple accepted · any image format')}</span>
        {steamAppId && isTauriHost() && (
          <button type="button" className="secondary-btn compact" onClick={fromSteam} disabled={busy}>{t('Bring in from Steam')}</button>
        )}
      </div>
      {error && <p className="save-files-error">{error}</p>}
      {steamNote && <p className="hint">{steamNote}</p>}
      {screenshots.length > 0 && (
        <div className="screenshots-grid">
          {screenshots.map((s, i) => (
            <figure key={s.id} className="screenshot-tile">
              <img
                src={assetSrc(s.path)}
                alt={s.caption || s.filename}
                loading="lazy"
                onClick={() => setLightboxIndex(i)}
                title={t('Click to view full size')}
              />
              <input
                className="screenshot-caption"
                placeholder={t('Caption (optional)')}
                value={s.caption ?? ''}
                onChange={(e) => setCaption(s.id, e.target.value)}
              />
              <button type="button" className="screenshot-delete" onClick={() => remove(s)} title={t('Delete')}>✕</button>
            </figure>
          ))}
        </div>
      )}
      {lightboxIndex !== null && (
        <ImageLightbox
          images={screenshots.map((s) => ({ src: s.path, caption: s.caption, label: s.filename }))}
          index={lightboxIndex}
          onIndex={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  )
}
