// Every boxed game copy, shelf by shelf: one group per console, with
// region, what's in the box and its condition.

import { useMemo } from 'react'
import type { AnyItem } from './types'
import { plural, t } from './i18n'
import { COMPLETENESS, CONDITIONS, REGIONS, labelOf, shelvesByPlatform } from './utils/physicalCopies'

interface Props {
  items: AnyItem[]
  onOpenItem: (item: AnyItem) => void
  onClose: () => void
}

export default function PhysicalCollectionModal({ items, onOpenItem, onClose }: Props) {
  const shelves = useMemo(() => shelvesByPlatform(items, t('No console')), [items])
  const total = shelves.reduce((n, s) => n + s.entries.length, 0)
  const label = <V extends string>(list: { value: V; label: string }[], v?: V) => { const l = labelOf(list, v); return l ? t(l) : '—' }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel physical-collection" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 820, width: '94vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{t('Physical collection')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {total === 0 ? (
            <p className="hint">{t('No physical copies yet. Add them from a game\'s Details tab, under Ownership → Physical copies.')}</p>
          ) : (
            <>
              <p className="hint" style={{ marginTop: 0 }}>
                {plural(total, '{n} copy', '{n} copies')}{' · '}{plural(shelves.length, '{n} console', '{n} consoles')}
              </p>
              {shelves.map((shelf) => (
                <section key={shelf.platform} className="physical-shelf">
                  <h3>{shelf.platform} <span className="hint">{shelf.entries.length}</span></h3>
                  <div className="importer-table-wrap">
                    <table className="importer-table">
                      <thead><tr><th>{t('Title')}</th><th style={{ width: 150 }}>{t('Region')}</th><th style={{ width: 150 }}>{t("What's included")}</th><th style={{ width: 110 }}>{t('Box condition')}</th></tr></thead>
                      <tbody>
                        {shelf.entries.map(({ item, copy }) => (
                          <tr key={copy.id}>
                            <td>
                              <button type="button" className="link-btn" onClick={() => { onOpenItem(item); onClose() }}>{item.title}</button>
                              {copy.note && <span className="hint">{' · '}{copy.note}</span>}
                            </td>
                            <td>{label(REGIONS, copy.region)}</td>
                            <td>{label(COMPLETENESS, copy.completeness)}</td>
                            <td>{label(CONDITIONS, copy.condition)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
