// Fetched metadata that would replace what's already on the form: one row
// per field with both values side by side, the user picks which to keep.
// Used by every library's fetchers (App.tsx → applyFetchedPatch).

import { useState } from 'react'
import { t } from '../i18n'
import { previewValue, type PatchConflict } from '../editor/patchConflicts'
import { assetSrc } from '../types/helpers'

/** Keys whose values are images (shown as thumbnails, not text). */
export const IMAGE_KEYS = new Set(['cover', 'bannerImage'])

interface Props {
  sourceLabel: string
  conflicts: PatchConflict[]
  onApply: (kept: Set<string>) => void
  onCancel: () => void
}

function Value({ conflict, side }: { conflict: PatchConflict; side: 'current' | 'incoming' }) {
  const v = conflict[side]
  if (IMAGE_KEYS.has(String(conflict.key)) && typeof v === 'string') {
    return <img className="merge-thumb" src={assetSrc(v)} alt="" />
  }
  const { text, count } = previewValue(v)
  return (
    <>
      {count !== undefined && <span className="merge-count">{count === 1 ? t('1 entry') : t('{n} entries', { n: count })}</span>}
      <span className="merge-text">{text}</span>
    </>
  )
}

export default function MetadataMergeModal({ sourceLabel, conflicts, onApply, onCancel }: Props) {
  // Fetching is asking for the new data, so it's picked by default.
  const [kept, setKept] = useState<Set<string>>(() => new Set())
  const pick = (key: string, keep: boolean) => setKept((prev) => {
    const next = new Set(prev)
    if (keep) next.add(key)
    else next.delete(key)
    return next
  })

  return (
    <div className="modal-overlay">
      <div className="modal-panel merge-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Choose what to keep')}</h2>
          <button type="button" className="panel-close" onClick={onCancel} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint merge-hint">
            {t('{source} has different values for some fields you already filled in. Pick the one to keep for each; empty fields were filled in already.', { source: sourceLabel })}
          </p>
          <div className="merge-bulk">
            <button type="button" className="secondary-btn compact" onClick={() => setKept(new Set(conflicts.map((c) => String(c.key))))}>{t('Keep all mine')}</button>
            <button type="button" className="secondary-btn compact" onClick={() => setKept(new Set())}>{t('Use all from {source}', { source: sourceLabel })}</button>
          </div>
          <ul className="merge-list">
            {conflicts.map((c) => {
              const key = String(c.key)
              const keep = kept.has(key)
              return (
                <li key={key} className="merge-row">
                  <div className="merge-label">{c.label}</div>
                  <div className="merge-options" role="radiogroup" aria-label={c.label}>
                    <button type="button" role="radio" aria-checked={keep} className={keep ? 'merge-option on' : 'merge-option'} onClick={() => pick(key, true)}>
                      <span className="merge-option-head">{t('Current')}</span>
                      <Value conflict={c} side="current" />
                    </button>
                    <button type="button" role="radio" aria-checked={!keep} className={!keep ? 'merge-option on' : 'merge-option'} onClick={() => pick(key, false)}>
                      <span className="merge-option-head">{sourceLabel}</span>
                      <Value conflict={c} side="incoming" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onCancel}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" onClick={() => onApply(kept)}>{t('Apply')}</button>
        </div>
      </div>
    </div>
  )
}
