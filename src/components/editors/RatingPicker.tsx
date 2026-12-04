// The item's rating on its library's scale: numbered pills for stars and
// 1–10 (clicking the current value clears it), a number box for 1–100.
// Whatever the scale, the value handed back is the stored 0–5.

import { useContext } from 'react'
import { EditorLibraryContext, fromScale, pickerSteps, toScale, useRatingScale } from '../../app/ratingScale'
import { t } from '../../i18n'

export default function RatingPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const scale = useRatingScale(useContext(EditorLibraryContext))
  const steps = pickerSteps(scale)
  if (!steps) {
    return (
      <div className="rating-picker rating-picker-number">
        <input
          type="number"
          min={0}
          max={100}
          step={1}
          value={value ? toScale(value, scale) : ''}
          placeholder="—"
          aria-label={t('Rating from 1 to 100')}
          onChange={(e) => onChange(e.target.value === '' ? 0 : fromScale(Number(e.target.value), scale))}
        />
        <span className="hint">/ 100</span>
      </div>
    )
  }
  return (
    <div className="rating-picker">
      {steps.map((n) => (
        <button key={n} type="button" className={n <= value ? 'rating-dot filled' : 'rating-dot'} onClick={() => onChange(value === n ? 0 : n)}>{toScale(n, scale)}</button>
      ))}
    </div>
  )
}
