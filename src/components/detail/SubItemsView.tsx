// A game's sub-entries on its page — DLC and expansions, addons, bundled
// games — as a grid of cover cards or a compact list. The chosen view is
// remembered on this device for every such section.

import { useState } from 'react'
import { t } from '../../i18n'
import { GameStatusIcon, GridIcon, ListIcon } from '../../icons'
import { assetSrc, getGameStatus, type GameStatus } from '../../types'

export interface SubItem {
  id: string
  name: string
  cover?: string
  status?: GameStatus
}

type View = 'grid' | 'list'
const VIEW_KEY = 'omnio.subItemsView'

function readView(): View {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}

export default function SubItemsView({ title, entries, zoomGroup }: { title: string; entries: SubItem[]; zoomGroup: string }) {
  const [view, setView] = useState<View>(readView)
  const choose = (v: View) => {
    setView(v)
    try { localStorage.setItem(VIEW_KEY, v) } catch { /* the choice just isn't remembered */ }
  }
  const status = (e: SubItem) => e.status && (
    <span className="pill static"><GameStatusIcon value={e.status} /> {getGameStatus(e.status).label}</span>
  )
  const cover = (e: SubItem) => e.cover
    ? <img className="zoomable" src={assetSrc(e.cover)} alt={e.name} data-zoom-group={zoomGroup} data-zoom-label={e.name} loading="lazy" />
    : <span>{e.name.charAt(0).toUpperCase()}</span>

  return (
    <div className="field-group">
      <div className="subitems-head">
        <label>{title}</label>
        <div className="seg" role="tablist" aria-label={t('View')}>
          <button type="button" role="tab" aria-selected={view === 'grid'} className={view === 'grid' ? 'on' : ''} onClick={() => choose('grid')} title={t('Grid')}><GridIcon size={14} /></button>
          <button type="button" role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'on' : ''} onClick={() => choose('list')} title={t('List')}><ListIcon size={14} /></button>
        </div>
      </div>
      {view === 'grid' ? (
        <div className="bundle-view-grid subitems-grid">
          {entries.map((e) => (
            <div key={e.id} className="bundle-view-card">
              <div className="bundle-view-cover">{cover(e)}</div>
              <div className="bundle-view-text">
                <div className="bundle-view-name">{e.name}</div>
                {status(e)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="subitems-list">
          {entries.map((e) => (
            <li key={e.id}>
              <span className="subitems-thumb">{cover(e)}</span>
              <span className="subitems-name">{e.name}</span>
              {status(e)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
