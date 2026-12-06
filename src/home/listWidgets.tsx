// Home widgets about titles still on the list: the ones waiting for
// their release, and price drops on games not bought yet.

import { useState } from 'react'
import { adultCover } from '../utils/adultContent'
import { thumbSrc } from '../types'
import { CATEGORIES } from '../categories'
import { isTauriHost } from '../utils/ipc-shim'
import { invoke } from '../utils/ipc'
import { dealCandidates, waitingForRelease } from './listWidgetData'
import { formatPrice, lookupPrices, type DealResult } from '../utils/priceWatch'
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

type DealCache = { at: number; ids: string[]; results: DealResult[] }

const CACHE_KEY = 'omnio-deals-cache-v2'
const CACHE_MS = 12 * 3600_000

function readCache(): DealCache | null {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as DealCache | null
    return c && Array.isArray(c.ids) && Date.now() - c.at < CACHE_MS ? c : null
  } catch {
    return null
  }
}

export function DealsWidget({ ctx, size }: { ctx: HomeContext; size: WidgetSize }) {
  const games = dealCandidates(ctx.items)
  const [cache, setCache] = useState<DealCache | null>(readCache)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  if (games.length === 0) return <p className="hint">{t('Games on your wishlist, or in your backlog without owning them, get their best current price here.')}</p>
  if (!isTauriHost()) return <p className="hint">{t('Prices can be checked from the desktop app.')}</p>

  // Games without a fresh price of their own (wishlist games keep theirs).
  const toCheck = games.filter((g) => !g.wishlist || !g.priceWatch)
  const check = async () => {
    setBusy(true)
    setFailed(false)
    try {
      const results = await lookupPrices(toCheck, ctx.priceSettings ?? {})
      const next = { at: Date.now(), ids: toCheck.map((g) => g.id), results }
      localStorage.setItem(CACHE_KEY, JSON.stringify(next))
      setCache(next)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  const priceOf = (g: (typeof games)[number]): DealResult => {
    if (g.wishlist && g.priceWatch) return g.priceWatch
    const i = cache ? cache.ids.indexOf(g.id) : -1
    return i >= 0 ? cache!.results[i] ?? null : null
  }
  const found = games.flatMap((g) => {
    const d = priceOf(g)
    return d && (d.cut ?? 0) >= 1 ? [{ game: g, deal: d }] : []
  }).sort((a, b) => (b.deal.cut ?? 0) - (a.deal.cut ?? 0))
  const known = games.some((g) => priceOf(g))
  const cap = size === 'small' ? 3 : size === 'medium' ? 5 : 10

  return (
    <>
      {!known && <p className="hint">{t('Look up the best current price for {n} games from your wishlist and backlog. Only their titles and Steam ids are sent.', { n: games.length })}</p>}
      {known && found.length === 0 && <p className="hint">{t('None of them is on sale right now.')}</p>}
      {found.length > 0 && (
        <ul className="home-1cc-list home-deals">
          {found.slice(0, cap).map(({ game, deal }) => (
            <li key={game.id}>
              <a href={deal.url ?? '#'} onClick={(e) => { e.preventDefault(); if (deal.url) openUrl(deal.url); else ctx.onOpenItem(game) }}>
                <span className="home-1cc-logo">
                  {game.cover ? <img {...adultCover(game)} src={thumbSrc(game.cover)} alt="" loading="lazy" /> : <span>{game.title.slice(0, 2).toUpperCase()}</span>}
                </span>
                <span className="home-1cc-body">
                  <span className="home-1cc-title">{game.title}</span>
                  <span className="home-1cc-meta">
                    <b>{formatPrice(deal.price, deal.currency)}</b>{' '}
                    {deal.regular != null && <s>{formatPrice(deal.regular, deal.currency)}</s>}
                    {deal.shop && <>{' · '}{deal.shop}</>}
                  </span>
                </span>
                <span className="home-deal-off">−{Math.round(deal.cut ?? 0)}%</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {failed && <p className="hint">{t("The price service couldn't be reached. Try again later.")}</p>}
      <div className="home-deals-foot">
        {toCheck.length > 0 && (
          <button type="button" className="ghost-btn" onClick={check} disabled={busy}>
            {busy ? t('Checking…') : cache ? t('Check again') : t('Check prices')}
          </button>
        )}
        <span className="hint">{ctx.priceSettings?.itadApiKey?.trim() ? t('Prices from IsThereAnyDeal.') : t('Prices from CheapShark, in US dollars.')}</span>
      </div>
    </>
  )
}

registerHomeWidget({
  id: 'game-deals',
  label: t('Game deals'),
  description: t("Price drops on your wishlist games, and on backlog games you don't own yet."),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  libraryFilter: false,
  render: (ctx, size) => <DealsWidget ctx={ctx} size={size} />,
})
