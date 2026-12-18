import type { KeyboardEvent } from 'react'
import { locale, plural, t } from '../i18n'
import { assetSrc } from '../types'
import type { GameGroup } from './accounts'
import { walletOf, type GachaField } from './fields'
import { playerLevelLabel } from './levels'
import { buildRoster } from './roster'
import { topsOf } from './stats'
import { shortDate } from '../utils/datePrefs'

interface Props {
  groups: GameGroup[]
  hidden: Set<GachaField>
  onOpen: (group: GameGroup) => void
}

function cardLine(g: GameGroup, hidden: Set<GachaField>): string {
  const { main } = g
  const wallet = walletOf(main)
  const num = (n: number) => n.toLocaleString(locale())
  const last = g.accounts.flatMap((a) => a.pulls).filter((p) => !p.baseline && !p.bannerStart).sort((a, b) => b.date.localeCompare(a.date))[0]
  const parts: [GachaField, string | null][] = [
    ['pulls', plural(pullsOf(g), '{n} pull', '{n} pulls')],
    ['level', main.playerLevel ? `${t(playerLevelLabel(main))} ${main.playerLevel}` : null],
    ['currency', wallet ? `${num(wallet.currency)} ${t(wallet.currencyName)}` : null],
    ['tickets', wallet ? `${num(wallet.tickets)} ${t('tickets')}` : null],
    ['available', wallet ? plural(wallet.available, '{n} pull you have', '{n} pulls you have') : null],
    ['tops', plural(g.accounts.reduce((n, a) => n + topsOf(a).length, 0), '{n} top pull', '{n} top pulls')],
    ['roster', plural(buildRoster(main).length, '{n} on the roster', '{n} on the roster')],
    ['accounts', g.accounts.length > 1 ? plural(g.accounts.length, '{n} account', '{n} accounts') : null],
    ['lastPull', last ? t('Last pull {date}', { date: shortDate(new Date(last.date + 'T00:00')) }) : null],
  ]
  return parts.filter(([k, v]) => v && !hidden.has(k)).map(([, v]) => v).join(' · ')
}

const pullsOf = (g: GameGroup) => g.accounts.reduce((n, a) => n + a.pulls.reduce((m, p) => m + (p.baseline || p.bannerStart ? 0 : p.count), 0), 0)

export default function GachaGameGrid({ groups, hidden, onOpen }: Props) {
  const keyOpen = (g: GameGroup) => (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(g) } }
  return (
    <div className="list grid gacha-grid">
      {groups.map((g) => {
        const { main } = g
        const line = cardLine(g, hidden)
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
