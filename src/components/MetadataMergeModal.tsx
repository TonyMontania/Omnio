// Everything a metadata source brings, before it reaches the form: fields
// that are empty now (filled in unless unticked), fields that already hold
// something else (pick which value to keep) and fields that already match.
// Used by every library's fetchers (App.tsx → applyFetchedPatch) and the
// artist profile autofill.

import { useState } from 'react'
import { plural, t } from '../i18n'
import { CheckIcon } from '../icons'
import { previewValue, type PatchConflict } from '../editor/patchConflicts'
import { assetSrc } from '../types/helpers'

/** Keys whose values are images (shown as thumbnails, not text). */
const IMAGE_KEYS = new Set(['cover', 'bannerImage'])

interface Props {
  sourceLabel: string
  /** Every field the source brings, each with its kind (see PatchConflict). */
  conflicts: PatchConflict[]
  /** `kept`: keys not to apply (new fields left out, current values kept). */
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
  // Fetching is asking for the new data, so everything is picked by default.
  const [kept, setKept] = useState<Set<string>>(() => new Set())
  const toggle = (key: string, keep: boolean) => setKept((prev) => {
    const next = new Set(prev)
    if (keep) next.add(key)
    else next.delete(key)
    return next
  })
  const kindOf = (c: PatchConflict) => c.kind ?? 'replace'
  const added = conflicts.filter((c) => kindOf(c) === 'new')
  const replaced = conflicts.filter((c) => kindOf(c) === 'replace')
  const unchanged = conflicts.filter((c) => kindOf(c) === 'same')
  const applying = conflicts.filter((c) => kindOf(c) !== 'same' && !kept.has(String(c.key))).length

  return (
    <div className="modal-overlay">
      <div className="modal-panel merge-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Data from {source}', { source: sourceLabel })}</h2>
          <button type="button" className="panel-close" onClick={onCancel} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint merge-hint">
            {t('Everything {source} brings. Untick a new field to leave it out, and pick which value to keep where you already had something.', { source: sourceLabel })}
          </p>

          {added.length > 0 && (
            <section className="merge-section">
              <h3 className="merge-section-head">
                {t('New ({n})', { n: added.length })}
                <span className="merge-section-actions">
                  <button type="button" className="link-btn" onClick={() => setKept((p) => new Set([...p].filter((k) => !added.some((c) => String(c.key) === k))))}>{t('All')}</button>
                  <button type="button" className="link-btn" onClick={() => setKept((p) => new Set([...p, ...added.map((c) => String(c.key))]))}>{t('None')}</button>
                </span>
              </h3>
              <ul className="merge-list">
                {added.map((c) => {
                  const key = String(c.key)
                  const on = !kept.has(key)
                  return (
                    <li key={key} className={on ? 'merge-row merge-new' : 'merge-row merge-new off'}>
                      <label className="merge-new-label">
                        <input type="checkbox" checked={on} onChange={(e) => toggle(key, !e.target.checked)} />
                        <span className="merge-label">{c.label}</span>
                      </label>
                      <div className="merge-new-value"><Value conflict={c} side="incoming" /></div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {replaced.length > 0 && (
            <section className="merge-section">
              <h3 className="merge-section-head">
                {t('Replaces what you have ({n})', { n: replaced.length })}
                <span className="merge-section-actions">
                  <button type="button" className="link-btn" onClick={() => setKept((p) => new Set([...p, ...replaced.map((c) => String(c.key))]))}>{t('Keep all mine')}</button>
                  <button type="button" className="link-btn" onClick={() => setKept((p) => new Set([...p].filter((k) => !replaced.some((c) => String(c.key) === k))))}>{t('Use all from {source}', { source: sourceLabel })}</button>
                </span>
              </h3>
              <ul className="merge-list">
                {replaced.map((c) => {
                  const key = String(c.key)
                  const keep = kept.has(key)
                  return (
                    <li key={key} className="merge-row">
                      <div className="merge-label">{c.label}</div>
                      <div className="merge-options" role="radiogroup" aria-label={c.label}>
                        <button type="button" role="radio" aria-checked={keep} className={keep ? 'merge-option on' : 'merge-option'} onClick={() => toggle(key, true)}>
                          <span className="merge-option-head">{t('Current')}</span>
                          <Value conflict={c} side="current" />
                        </button>
                        <button type="button" role="radio" aria-checked={!keep} className={!keep ? 'merge-option on' : 'merge-option'} onClick={() => toggle(key, false)}>
                          <span className="merge-option-head">{sourceLabel}</span>
                          <Value conflict={c} side="incoming" />
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {unchanged.length > 0 && (
            <section className="merge-section">
              <h3 className="merge-section-head">{t('Already the same ({n})', { n: unchanged.length })}</h3>
              <ul className="merge-list merge-same">
                {unchanged.map((c) => (
                  <li key={String(c.key)} className="merge-row merge-new off">
                    <span className="merge-same-check"><CheckIcon size={13} /></span>
                    <span className="merge-label">{c.label}</span>
                    <div className="merge-new-value"><Value conflict={c} side="incoming" /></div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onCancel}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" onClick={() => onApply(kept)}>
            {applying === 0 ? t('Apply') : plural(applying, 'Apply {n} field', 'Apply {n} fields')}
          </button>
        </div>
      </div>
    </div>
  )
}
