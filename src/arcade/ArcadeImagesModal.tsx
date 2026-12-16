// Cover, banner and logo of an arcade game: upload from the PC or pick
// from SteamGridDB. Files are saved like library images and end up in
// assets/Arcade/<game>/ (asset_layout.rs) on the next save.

import { lazy, Suspense, useRef, useState } from 'react'
import { t } from '../i18n'
import type { ArcadeGame } from '../types/arcade'
import { assetSrc } from '../types'
import { assetBasename, pickImageToDataUrl } from '../utils/files'

const SteamGridDbPicker = lazy(() => import('../SteamGridDbPicker'))

type Slot = 'cover' | 'bannerImage' | 'logo'
const SLOTS: { key: Slot; label: string; kind: 'cover' | 'banner' | 'logo'; sgdb: 'grids' | 'heroes' | 'logos' }[] = [
  { key: 'cover', label: 'Cover', kind: 'cover', sgdb: 'grids' },
  { key: 'bannerImage', label: 'Banner', kind: 'banner', sgdb: 'heroes' },
  { key: 'logo', label: 'Logo', kind: 'logo', sgdb: 'logos' },
]

interface Props {
  game: ArcadeGame
  sgdbApiKey?: string
  onUpdate: (patch: Partial<ArcadeGame>) => void
  onClose: () => void
}

function SlotRow({ game, slot, onUpdate, onSgdb }: { game: ArcadeGame; slot: typeof SLOTS[number]; onUpdate: Props['onUpdate']; onSgdb: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const value = game[slot.key]
  const upload = pickImageToDataUrl(async (dataUrl) => {
    const rel = await window.ipcRenderer.invoke('image:save', 'arcade', slot.kind, dataUrl, assetBasename(game.title, slot.kind)) as string | null
    if (rel) onUpdate({ [slot.key]: rel })
  })
  return (
    <div className={`arcade-image-row ${slot.kind}`}>
      <div className="arcade-image-preview">
        {value ? <img src={assetSrc(value)} alt="" /> : <span>{t('None')}</span>}
      </div>
      <div className="arcade-image-body">
        <div className="arcade-image-label">{t(slot.label)}</div>
        <div className="upload-row">
          <button type="button" className="upload-btn" onClick={() => input.current?.click()}>{t('Upload from PC')}</button>
          <button type="button" className="upload-btn" onClick={onSgdb}>{t('↗ SteamGridDB')}</button>
          {value && <button type="button" className="upload-btn clear" onClick={() => onUpdate({ [slot.key]: undefined })}>{t('Clear')}</button>}
        </div>
        <input type="file" accept="image/*" ref={input} style={{ display: 'none' }} onChange={upload} />
      </div>
    </div>
  )
}

export default function ArcadeImagesModal({ game, sgdbApiKey, onUpdate, onClose }: Props) {
  const [sgdbFor, setSgdbFor] = useState<typeof SLOTS[number] | null>(null)
  return (
    <div className="modal-overlay">
      <div className="modal-panel arcade-images-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Images')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          {SLOTS.map((s) => <SlotRow key={s.key} game={game} slot={s} onUpdate={onUpdate} onSgdb={() => setSgdbFor(s)} />)}
        </div>
        <div className="modal-footer">
          <button type="button" className="primary-btn" onClick={onClose}>{t('Done')}</button>
        </div>
      </div>
      {sgdbFor && (
        <Suspense fallback={null}>
          <SteamGridDbPicker
            apiKey={sgdbApiKey}
            initialQuery={game.title}
            kinds={[sgdbFor.sgdb]}
            onPick={(rel) => onUpdate({ [sgdbFor.key]: rel })}
            onClose={() => setSgdbFor(null)}
          />
        </Suspense>
      )}
    </div>
  )
}
