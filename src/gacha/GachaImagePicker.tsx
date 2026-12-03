// Picks an image for a gacha game or roster entry: click to choose a
// file, or drop one on it. The file is saved like library images and
// moved to Gacha/<game>/ on the next save (asset_layout.rs).

import { useRef } from 'react'
import { assetSrc } from '../types'
import { assetBasename, imageDropHandlers, pickImageToDataUrl } from '../utils/files'
import { t } from '../i18n'

interface Props {
  value?: string
  kind: 'portrait' | 'cover' | 'pulls' | 'events'
  /** Name the file is saved under. */
  hint: string
  round?: boolean
  onChange: (path: string | undefined) => void
}

export default function GachaImagePicker({ value, kind, hint, round, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const save = async (dataUrl: string) => {
    const rel = await window.ipcRenderer.invoke('image:save', 'gacha', kind, dataUrl, assetBasename(hint, kind)) as string | null
    if (rel) onChange(rel)
  }
  return (
    <div className="gacha-image-picker">
      <button
        type="button"
        className={`gacha-image-drop${round ? ' round' : ''}`}
        onClick={() => input.current?.click()}
        title={t('Choose an image, or drop one here')}
        {...imageDropHandlers((d) => { void save(d) })}
      >
        {value ? <img src={assetSrc(value)} alt="" /> : <span>{t('Image')}</span>}
      </button>
      {value && <button type="button" className="gacha-link" onClick={() => onChange(undefined)}>{t('Remove image')}</button>}
      <input ref={input} type="file" accept="image/*" hidden onChange={pickImageToDataUrl((d) => { void save(d) })} />
    </div>
  )
}
