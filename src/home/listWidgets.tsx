// Home widgets about titles still on the list: the ones waiting for
// their release, and price drops on games not bought yet.

import { useState } from 'react'
import { adultCover } from '../utils/adultContent'
import { thumbSrc } from '../types'
import { CATEGORIES } from '../categories'
import { isTauriHost } from '../utils/ipc-shim'
import { invoke } from '../utils/ipc'
import { dealCandidates, waitingForRelease } from './listWidgetData'
import { registerHomeWidget, type HomeContext, type WidgetSize } from './registry'
import { locale, plural, t } from '../i18n'

const DAY = 86_400_000
// External links open in the system browser, like the rest of the app.
const openUrl = (url: string) => { void invoke('updates:open-url', url) }

function whenLabel(at: Date, precision: 'day' | 'month' | 'year', now = new Date()): string {
  if (precision === 'year') return String(at.getFullYear())
  if (precision === 'month') return at.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const days = Math.round((at.getTime() - today.getTime()) / DAY)
  if (days === 0) return t('Today')
  if (days === 1) return t('Tomorrow')
  return plural(days, 'In {n} day', 'In {n} days')
}

registerHomeWidget({
  id: 'waiting-release',
  label: t('Waiting for release'),
  description: t('Titles on your list that haven\'t come out yet, soonest first.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const list = waitingForRelease(ctx.items)
    if (list.length === 0) return <p className="hint">{t('Titles you plan to get to that have a release date still ahead show up here.')}</p>
    const cap = size === 'small' ? 3 : size === 'medium' ? 5 : 10
    return (
      <ul className="home-1cc-list">
        {list.slice(0, cap).map(({ item, at, precision }) => (
          <li key={item.id}>
            <button type="button" onClick={() => ctx.onOpenItem(item)}>
              <span className="home-1cc-logo">
                {item.cover ? <img {...adultCover(item)} src={thumbSrc(item.cover)} alt="" loading="lazy" /> : <span>{item.title.slice(0, 2).toUpperCase()}</span>}
              </span>
              <span className="home-1cc-body">
                <span className="home-1cc-title">{item.title}</span>
                <span className="home-1cc-meta">
                  {CATEGORIES.find((c) => c.id === item.categoryId)?.label}
                  {precision === 'day' && <> · {at.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })}</>}
                </span>
              </span>
              <span className="home-1cc-date">{whenLabel(at, precision)}</span>
            </button>
          </li>
        ))}
      </ul>
    )
  },
})

// ── Deals ────────────────────────────────────────────────────────────

type Deal = { title: string; salePrice: string; normalPrice: string; savings: string; dealID: string }
type DealCache = { at: number; titles: string[]; deals: (Deal | null)[] }

const CACHE_KEY = 'omnio-deals-cache'
const CACHE_MS = 12 * 3600_000

function readCache(): DealCache | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as DealCache | null
    return c && Date.now() - c.at < CACHE_MS ? c : null
  } catch {
    return null
  }
}

const dealUrl = (d: Deal) => `https://www.cheapshark.com/redirect?dealID=${d.dealID}`

export function DealsWidget({ ctx, size }: { ctx: HomeContext; size: WidgetSize }) {
  const games = dealCandidates(ctx.items)
  const titles = games.map((g) => g.title)
  const [cache, setCache] = useState<DealCache | null>(readCache)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  if (games.length === 0) return <p className="hint">{t('Games in your backlog that you don\'t own yet get their best current price here.')}</p>
  if (!isTauriHost()) return <p className="hint">{t('Prices can be checked from the desktop app.')}</p>

  const check = async () => {
    setBusy(true)
    setFailed(false)
    try {
      const deals = await window.ipcRenderer.invoke('deals:lookup', titles) as (Deal | null)[]
      const next = { at: Date.now(), titles, deals: Array.isArray(deals) ? deals : [] }
      localStorage.setItem(CACHE_KEY, JSON.stringify(next))
      setCache(next)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const found = cache
    ? games.flatMap((g) => {
      const d = cache.deals[cache.titles.indexOf(g.title)]
      return d && Number(d.savings) >= 1 ? [{ game: g, deal: d }] : []
    }).sort((a, b) => Number(b.deal.savings) - Number(a.deal.savings))
    : []
  const cap = size === 'small' ? 3 : size === 'medium' ? 5 : 10

  return (
    <>
      {!cache && <p className="hint">{t('Look up the best current price for {n} games from your backlog that you don\'t own yet. Only their titles are sent to CheapShark.', { n: games.length })}</p>}
      {cache && found.length === 0 && <p className="hint">{t('None of them is on sale right now.')}</p>}
      {found.length > 0 && (
        <ul className="home-1cc-list home-deals">
          {found.slice(0, cap).map(({ game, deal }) => (
            <li key={game.id}>
              <a href={dealUrl(deal)} onClick={(e) => { e.preventDefault(); openUrl(dealUrl(deal)) }}>
                <span className="home-1cc-logo">
                  {game.cover ? <img {...adultCover(game)} src={thumbSrc(game.cover)} alt="" loading="lazy" /> : <span>{game.title.slice(0, 2).toUpperCase()}</span>}
                </span>
                <span className="home-1cc-body">
                  <span className="home-1cc-title">{game.title}</span>
                  <span className="home-1cc-meta">
                    <b>${deal.salePrice}</b> <s>${deal.normalPrice}</s>
                  </span>
                </span>
                <span className="home-deal-off">−{Math.round(Number(deal.savings))}%</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {failed && <p className="hint">{t('CheapShark couldn\'t be reached. Try again later.')}</p>}
      <div className="home-deals-foot">
        <button type="button" className="ghost-btn" onClick={check} disabled={busy}>
          {busy ? t('Checking…') : cache ? t('Check again') : t('Check prices')}
        </button>
        <span className="hint">{t('Prices from CheapShark, in US dollars.')}</span>
      </div>
    </>
  )
}

registerHomeWidget({
  id: 'game-deals',
  label: t('Game deals'),
  description: t('Price drops on games in your backlog that you don\'t own yet. Checked only when you ask.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  libraryFilter: false,
  render: (ctx, size) => <DealsWidget ctx={ctx} size={size} />,
})
