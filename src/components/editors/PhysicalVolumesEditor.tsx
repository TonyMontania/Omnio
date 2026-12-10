// The printed volumes of a series on the shelf: tap a number to mark it
// owned, or type ranges ("1-12, 15"). Shows what's missing up to the last
// volume out, the edition's publisher and the price of one volume.

import { useState } from 'react'
import type { PhysicalVolumes } from '../../types/entities'
import { plural, t } from '../../i18n'
import { formatVolumes, lastVolume, missingVolumes, parseVolumes, priceNumber, shelfCost } from '../../utils/physicalVolumes'

interface Props {
  value?: PhysicalVolumes
  onChange: (next: PhysicalVolumes | undefined) => void
  /** Volumes out so far, from the progress tab. */
  totalVolumes: string
}

export default function PhysicalVolumesEditor({ value, onChange, totalVolumes }: Props) {
  const owned = value?.owned ?? []
  const [extra, setExtra] = useState(0)
  const [ranges, setRanges] = useState('')
  const last = lastVolume({ totalVolumes }, owned)
  const shown = Math.max(last + extra, 1)
  const missing = missingVolumes({ totalVolumes }, owned)
  const each = priceNumber(value?.price)

  const save = (next: Partial<PhysicalVolumes>) => {
    const merged: PhysicalVolumes = { owned, ...value, ...next }
    if (!merged.publisher) delete merged.publisher
    if (!merged.price) delete merged.price
    onChange(merged.owned.length || merged.publisher || merged.price ? merged : undefined)
  }
  const setOwned = (list: number[]) => save({ owned: [...new Set(list)].sort((a, b) => a - b) })
  const toggle = (n: number) => setOwned(owned.includes(n) ? owned.filter((x) => x !== n) : [...owned, n])
  const addRanges = () => {
    const list = parseVolumes(ranges)
    if (!list.length) return
    setOwned([...owned, ...list])
    setRanges('')
  }

  return (
    <div className="field-group physical-volumes">
      <label>{t('Physical volumes')}</label>
      <div className="physical-volume-grid" role="group" aria-label={t('Volumes you own')}>
        {Array.from({ length: shown }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            className={owned.includes(n) ? 'pill active' : 'pill'}
            aria-pressed={owned.includes(n)}
            onClick={() => toggle(n)}
            title={owned.includes(n) ? t('Vol. {number}: on your shelf', { number: n }) : t('Vol. {number}: missing', { number: n })}
          >
            {n}
          </button>
        ))}
        <button type="button" className="pill" onClick={() => setExtra((x) => x + 1)} title={t('Show one more volume')} aria-label={t('Show one more volume')}>+</button>
      </div>
      <div className="physical-volume-tools">
        <input
          value={ranges}
          onChange={(e) => setRanges(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addRanges() } }}
          placeholder={t('Add several: 1-12, 15')}
          aria-label={t('Add several volumes')}
        />
        <button type="button" className="secondary-btn" onClick={addRanges} disabled={!ranges.trim()}>{t('Add')}</button>
        {last > 0 && owned.length < last && <button type="button" className="ghost-btn" onClick={() => setOwned(Array.from({ length: last }, (_, i) => i + 1))}>{t('I have them all')}</button>}
        {owned.length > 0 && <button type="button" className="ghost-btn" onClick={() => setOwned([])}>{t('Clear')}</button>}
      </div>
      <div className="field-row">
        <input value={value?.publisher ?? ''} onChange={(e) => save({ publisher: e.target.value })} placeholder={t('Edition publisher (e.g. Ivrea, Panini, Viz)')} aria-label={t('Edition publisher')} />
        <input value={value?.price ?? ''} onChange={(e) => save({ price: e.target.value })} placeholder={t('Price per volume')} aria-label={t('Price per volume')} />
      </div>
      {owned.length > 0 && (
        <p className="hint">
          {last > 0 ? t('You have {n} of {total}', { n: owned.length, total: last }) : plural(owned.length, '{n} volume', '{n} volumes')}
          {missing.length > 0 && <>{' · '}{t('Missing: {list}', { list: formatVolumes(missing) })}</>}
          {each && <>{' · '}{t('About {amount} on the shelf', { amount: shelfCost(value?.price, each * owned.length) })}</>}
        </p>
      )}
    </div>
  )
}
