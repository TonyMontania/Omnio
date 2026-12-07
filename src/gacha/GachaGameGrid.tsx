// Gacha opens on its games as a grid of covers, like the other libraries;
// each opens its own page. A game with no cover shows its icon on its
// colour, and one with neither its initial.

import type { KeyboardEvent } from 'react'
import { plural } from '../i18n'
import { assetSrc } from '../types'
import type { GameGroup } from './accounts'

interface Props {
  groups: GameGroup[]
  onOpen: (group: GameGroup) => void
}

const pullsOf = (g: GameGroup) => g.accounts.reduce((n, a) => n + a.pulls.reduce((m, p) => m + (p.baseline || p.bannerStart ? 0 : p.count), 0), 0)

export default function GachaGameGrid({ groups, onOpen }: Props) {
  const keyOpen = (g: GameGroup) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(g) } }
  return (
    <div className="list grid gacha-grid">
      {groups.map((g) => {
        const { main } = g
        const line = [plural(pullsOf(g), '{n} pull', '{n} pulls'), g.accounts.length > 1 ? plural(g.accounts.length, '{n} account', '{n} accounts') : ''].filter(Boolean).join(' · ')
        return (
          <div key={g.key} className="item-card gacha-card" role="button" tabIndex={0} onClick={() => onOpen(g)} onKeyDown={keyOpen(g)} style={{ ['--game' as string]: main.color ?? 'var(--accent)' }}>
            <div className="cover-wrap">
              {main.poster
                ? <img src={assetSrc(main.poster)} alt={main.title} loading="lazy" decoding="async" />
                : (
                  <div className="cover-placeholder gacha-card-art">
                    {main.cover ? <img className="gacha-card-icon" src={assetSrc(main.cover)} alt={main.title} loading="lazy" decoding="async" /> : main.title.charAt(0).toUpperCase()}
                  </div>
                )}
            </div>
            <div className="item-info">
              <div className="card-title-row"><h3 title={main.title}>{main.title}</h3></div>
              <p className="card-line" title={line}><span className="card-details">{line}</span></p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
