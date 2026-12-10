// Every series with printed volumes: which you have, which you're
// missing up to the last one out, and the edition you collect. Series
// with gaps come first, so it doubles as a shopping list.

import { useMemo, useState } from 'react'
import type { AnyItem } from './types'
import { CATEGORIES } from './categories'
import { plural, t } from './i18n'
import { formatVolumes, volumeShelves } from './utils/physicalVolumes'

interface Props {
  items: AnyItem[]
  onOpenItem: (item: AnyItem) => void
  onClose: () => void
}

export default function VolumeShelfModal({ items, onOpenItem, onClose }: Props) {
  const shelves = useMemo(() => volumeShelves(items), [items])
  const [onlyMissing, setOnlyMissing] = useState(false)
  const shown = onlyMissing ? shelves.filter((s) => s.missing.length) : shelves
  const owned = shelves.reduce((n, s) => n + s.owned.length, 0)
  const missing = shelves.reduce((n, s) => n + s.missing.length, 0)
  const libraryOf = (item: AnyItem) => CATEGORIES.find((c) => c.id === item.categoryId)?.label ?? ''

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820, width: '94vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{t('Physical volumes')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {shelves.length === 0 ? (
            <p className="hint">{t('No printed volumes yet. Mark the ones you have from a series\' Details tab, under Physical volumes.')}</p>
          ) : (
            <>
              <p className="hint" style={{ marginTop: 0 }}>
                {plural(shelves.length, '{n} title', '{n} titles')}{' · '}{plural(owned, '{n} volume on the shelf', '{n} volumes on the shelf')}
                {missing > 0 && <>{' · '}{plural(missing, '{n} volume missing', '{n} volumes missing')}</>}
              </p>
              <label className="mal-skip">
                <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
                {t('Only series missing volumes')}
              </label>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead><tr><th>{t('Title')}</th><th style={{ width: 120 }}>{t('You have')}</th><th>{t('Missing')}</th><th style={{ width: 140 }}>{t('Edition publisher')}</th></tr></thead>
                  <tbody>
                    {shown.map(({ item, owned: have, missing: gaps, volumes }) => (
                      <tr key={item.id}>
                        <td>
                          <button type="button" className="link-btn" onClick={() => { onOpenItem(item); onClose() }}>{item.title}</button>
                          <span className="hint">{' · '}{libraryOf(item)}</span>
                        </td>
                        <td>{formatVolumes(have)}</td>
                        <td>{gaps.length ? formatVolumes(gaps) : t('None')}</td>
                        <td>{volumes.publisher ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
