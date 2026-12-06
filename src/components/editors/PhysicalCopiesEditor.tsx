// The boxed copies of a game on the player's shelf: console, region,
// format, what's in the box and the box's condition.

import type { PhysicalCopy } from '../../types/entities'
import { t } from '../../i18n'
import { COMPLETENESS, CONDITIONS, FORMATS, REGIONS } from '../../utils/physicalCopies'

interface Props {
  copies: PhysicalCopy[]
  onChange: (next: PhysicalCopy[]) => void
  /** The game's platforms, offered first for each copy. */
  platforms: string[]
}

export default function PhysicalCopiesEditor({ copies, onChange, platforms }: Props) {
  const add = () => onChange([...copies, { id: crypto.randomUUID(), platform: platforms.length === 1 ? platforms[0] : undefined }])
  const patch = (id: string, next: Partial<PhysicalCopy>) => onChange(copies.map((c) => {
    if (c.id !== id) return c
    const merged: PhysicalCopy = { ...c, ...next }
    for (const k of Object.keys(next) as (keyof PhysicalCopy)[]) if (!merged[k]) delete merged[k]
    return merged
  }))
  const pick = <V extends string>(id: string, key: keyof PhysicalCopy, value: V | undefined, list: { value: V; label: string }[], empty: string) => (
    <select value={value ?? ''} aria-label={empty} onChange={(e) => patch(id, { [key]: e.target.value || undefined })}>
      <option value="">{empty}</option>
      {list.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
    </select>
  )

  return (
    <div className="field-group">
      <div className="game-store-head">
        <label>{t('Physical copies')}</label>
        <button type="button" className="secondary-btn" onClick={add}>{t('+ Add copy')}</button>
      </div>
      {copies.length === 0 ? (
        <p className="hint">{t('One row per boxed copy on your shelf: console, region and how complete it is.')}</p>
      ) : (
        <ul className="game-purchase-list">
          {copies.map((c) => (
            <li key={c.id} className="game-purchase physical-copy">
              <input
                list="physical-copy-platforms"
                placeholder={t('Console')}
                aria-label={t('Console')}
                value={c.platform ?? ''}
                onChange={(e) => patch(c.id, { platform: e.target.value || undefined })}
              />
              {pick(c.id, 'region', c.region, REGIONS, t('Region'))}
              {pick(c.id, 'format', c.format, FORMATS, t('Format'))}
              {pick(c.id, 'completeness', c.completeness, COMPLETENESS, t("What's included"))}
              {pick(c.id, 'condition', c.condition, CONDITIONS, t('Box condition'))}
              <input placeholder={t('Note (edition, serial, where it came from…)')} value={c.note ?? ''} onChange={(e) => patch(c.id, { note: e.target.value || undefined })} />
              <button type="button" className="game-store-remove" onClick={() => onChange(copies.filter((x) => x.id !== c.id))} title={t('Remove copy')} aria-label={t('Remove copy')}>✕</button>
            </li>
          ))}
        </ul>
      )}
      <datalist id="physical-copy-platforms">
        {platforms.map((p) => <option key={p} value={p} />)}
      </datalist>
    </div>
  )
}
