import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { GachaFocus, GachaGame } from '../types/gacha'
import { t } from '../i18n'
import { assetSrc } from '../types'
import { DEFAULT_FOCUS, focusStyle, frameOf, rarityColor } from './frames'

interface Props {
  game: GachaGame
  src: string
  rarity: number
  focus?: GachaFocus
  onChange: (focus: GachaFocus | undefined) => void
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const round = (n: number) => Math.round(n * 10) / 10

/** Drag the player's own card picture to place it, and zoom in on it, with the card's own shape as the preview. */
export default function FocusEditor({ game, src, rarity, focus, onChange }: Props) {
  const [draft, setDraft] = useState<GachaFocus>(focus ?? DEFAULT_FOCUS)
  const drag = useRef<{ x: number; y: number; from: GachaFocus; w: number; h: number } | null>(null)
  useEffect(() => setDraft(focus ?? DEFAULT_FOCUS), [focus, src])

  const commit = (next: GachaFocus) => {
    const same = next.x === DEFAULT_FOCUS.x && next.y === DEFAULT_FOCUS.y && next.zoom === DEFAULT_FOCUS.zoom
    onChange(same ? undefined : next)
  }
  const down = (e: PointerEvent<HTMLSpanElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    drag.current = { x: e.clientX, y: e.clientY, from: draft, w: r.width, h: r.height }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    const d = drag.current
    if (!d) return
    // Dragging the picture right shows more of its left side, so the focus moves the other way.
    const k = 100 / d.from.zoom
    setDraft({ ...d.from, x: round(clamp(d.from.x - ((e.clientX - d.x) / d.w) * k, 0, 100)), y: round(clamp(d.from.y - ((e.clientY - d.y) / d.h) * k, 0, 100)) })
  }
  const up = () => {
    if (!drag.current) return
    drag.current = null
    commit(draft)
  }
  const frame = frameOf(game)
  const changed = !!focus

  return (
    <div className="focus-editor">
      <div className={`gacha-unit focus-editor-card${frame ? ` framed frame-${frame}` : ''}`} style={{ '--rc': rarityColor(game, rarity) } as CSSProperties}>
        <span
          className="gacha-unit-art focus-editor-art"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          role="presentation"
        >
          <img src={assetSrc(src)} alt="" draggable={false} referrerPolicy="no-referrer" style={focusStyle(draft)} />
        </span>
      </div>
      <div className="focus-editor-side">
        <h4>{t('Framing')}</h4>
        <p className="hint">{t('Drag the picture to place it on the card. The slider zooms in.')}</p>
        <label className="focus-editor-zoom">
          <span>{t('Zoom')}</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={draft.zoom}
            onChange={(e) => setDraft((d) => ({ ...d, zoom: Number(e.target.value) }))}
            onPointerUp={(e) => commit({ ...draft, zoom: Number(e.currentTarget.value) })}
            onKeyUp={(e) => commit({ ...draft, zoom: Number(e.currentTarget.value) })}
          />
        </label>
        {changed && <button type="button" className="secondary-btn compact" onClick={() => onChange(undefined)}>{t('Center again')}</button>}
      </div>
    </div>
  )
}
