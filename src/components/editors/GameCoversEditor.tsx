// A game's covers: the main one (Item.cover, shown everywhere in the
// library) and any others the user keeps — another region, the physical
// box, fan art. The star makes a cover the main one; the old main one
// moves to the extras, so nothing is lost by switching.

import { useRef, useState } from 'react'
import { t } from '../../i18n'
import { StarIcon, XIcon } from '../../icons'
import type { AltCover } from '../../types'
import { assetSrc } from '../../types'
import { assetBasename, fileToDataUrl } from '../../utils/files'
import { dropZoneRef, nativeDropActive } from '../../utils/nativeDrop'

interface Props {
  title: string
  cover: string
  setCover: (v: string) => void
  altCovers: AltCover[]
  setAltCovers: (fn: (prev: AltCover[]) => AltCover[]) => void
  onRequestSgdb?: () => void
}

export default function GameCoversEditor({ title, cover, setCover, altCovers, setAltCovers, onRequestSgdb }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)

  const saveAll = async (dataUrls: string[]) => {
    setBusy(true)
    try {
      const added: AltCover[] = []
      for (const dataUrl of dataUrls) {
        const rel = await window.ipcRenderer.invoke('image:save', 'videojuegos', 'cover', dataUrl, assetBasename(title, 'cover')) as string | null
        if (rel) added.push({ id: crypto.randomUUID(), path: rel })
      }
      if (added.length === 0) return
      // With no main cover yet, the first one becomes it.
      if (!cover) {
        setCover(added[0].path)
        added.shift()
      }
      if (added.length > 0) setAltCovers((prev) => [...prev, ...added])
    } finally {
      setBusy(false)
    }
  }

  const makeMain = (alt: AltCover) => {
    setAltCovers((prev) => {
      const rest = prev.filter((c) => c.id !== alt.id)
      return cover ? [{ id: crypto.randomUUID(), path: cover }, ...rest] : rest
    })
    setCover(alt.path)
  }

  const dropRef = dropZoneRef(async (paths) => {
    const urls: string[] = []
    for (const p of paths) {
      const url = await window.ipcRenderer.invoke('image:read-path', p) as string | null
      if (url) urls.push(url)
    }
    await saveAll(urls)
  })

  return (
    <div
      ref={dropRef}
      className="field-group game-covers"
      data-dropzone-active={dragging ? '1' : undefined}
      onDragOver={(e) => { if (Array.from(e.dataTransfer.items ?? []).some((i) => i.kind === 'file')) { e.preventDefault(); setDragging(true) } }}
      onDragLeave={() => setDragging(false)}
      onDrop={async (e) => {
        e.preventDefault()
        setDragging(false)
        if (nativeDropActive()) return
        const files = Array.from(e.dataTransfer.files).filter((f) => f.type.startsWith('image/'))
        await saveAll(await Promise.all(files.map(fileToDataUrl)))
      }}
    >
      <div className="game-covers-grid">
        {cover && (
          <figure className="game-cover-tile main">
            <img src={assetSrc(cover)} alt="" />
            <span className="game-cover-badge"><StarIcon size={11} />{t('Main')}</span>
          </figure>
        )}
        {altCovers.map((c) => (
          <figure key={c.id} className="game-cover-tile">
            <img src={assetSrc(c.path)} alt="" />
            <div className="game-cover-actions">
              <button type="button" onClick={() => makeMain(c)} title={t('Make it the main cover')} aria-label={t('Make it the main cover')}><StarIcon size={13} /></button>
              <button type="button" onClick={() => setAltCovers((prev) => prev.filter((x) => x.id !== c.id))} title={t('Remove')} aria-label={t('Remove')}><XIcon size={13} /></button>
            </div>
            <input
              className="game-cover-label"
              value={c.label ?? ''}
              placeholder={t('Label (optional)')}
              onChange={(e) => setAltCovers((prev) => prev.map((x) => (x.id === c.id ? { ...x, label: e.target.value || undefined } : x)))}
            />
          </figure>
        ))}
        <div className="game-cover-tile add">
          <button type="button" className="game-cover-add" onClick={() => fileInput.current?.click()} disabled={busy}>
            <span className="game-cover-plus" aria-hidden>+</span>
            {busy ? t('Saving…') : t('Add covers')}
          </button>
          {onRequestSgdb && <button type="button" className="upload-btn" onClick={onRequestSgdb}>{t('↗ SteamGridDB')}</button>}
          <span className="game-cover-hint">{t('or drop images here')}</span>
        </div>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          await saveAll(await Promise.all(files.map(fileToDataUrl)))
        }}
      />
    </div>
  )
}
