// Slider for the grid card size, used in Appearance settings and in the
// library's view options. Dragging previews the size; it's saved once on
// release, since every settings change writes the library to disk.

import type { CSSProperties } from 'react'
import { CARD_SIZE_MAX, CARD_SIZE_MIN } from '../app/cardSize'
import { t } from '../i18n'
import { GridIcon } from '../icons'

export interface CardSizeControl { value: number; preview: (px: number) => void; commit: (px: number) => void }

export default function CardSizeSlider({ value, preview, commit }: CardSizeControl) {
  return (
    <div className="card-size-slider">
      <span className="card-size-icon small" aria-hidden><GridIcon size={12} /></span>
      <input
        type="range"
        min={CARD_SIZE_MIN}
        max={CARD_SIZE_MAX}
        step={5}
        value={value}
        onChange={(e) => preview(Number(e.target.value))}
        onPointerUp={(e) => commit(Number(e.currentTarget.value))}
        onKeyUp={(e) => commit(Number(e.currentTarget.value))}
        onBlur={(e) => commit(Number(e.currentTarget.value))}
        onDoubleClick={() => commit(150)}
        aria-label={t('Card size')}
        title={t('Double-click to reset')}
        style={{ '--fill': `${((value - CARD_SIZE_MIN) / (CARD_SIZE_MAX - CARD_SIZE_MIN)) * 100}%` } as CSSProperties}
      />
      <span className="card-size-icon" aria-hidden><GridIcon size={18} /></span>
    </div>
  )
}
