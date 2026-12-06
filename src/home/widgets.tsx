// Built-in home widgets. Importing the module registers each one as a
// side effect via `registerHomeWidget`.

import React from 'react'
import RatingText from '../components/RatingText'
import { adultCover } from '../utils/adultContent'
import type { Item, Weekday } from '../types'
import { thumbSrc, WEEKDAY_OPTIONS } from '../types'
import { airingWeekday, isCurrentlyAiring } from '../utils/airing'
import { CATEGORIES } from '../categories'
import { CalendarIcon, CheckIcon } from '../icons'
import { registerHomeWidget, type WidgetSize } from './registry'
import { RUN_FLAG_OPTIONS } from '../types/arcade'
import { buildRoster } from '../gacha/roster'
import { upcomingBirthdays, type Birthday } from '../gacha/calendar'
import FillGrid from './FillGrid'
import { locale, plural, t } from '../i18n'
import { orderWeek, shortDate } from '../utils/datePrefs'
import { markNextDone, nextUnit, type NextUnit } from '../utils/upNext'

function recencyScore(it: Item): number {
  const f = it.finishedAt ? new Date(it.finishedAt).getTime() : 0
  const c = it.createdAt ?? 0
  return Math.max(f, c)
}
function inProgressLabel(it: Item): string | null {
  if (it.gameStatus === 'playing') return t('Playing')
  if (it.watchStatus === 'watching') return t('Watching')
  if (it.seriesStatus === 'watching') return t('Watching')
  if (it.mangaStatus === 'reading') return t('Reading')
  if (it.bookStatus === 'reading') return t('Reading')
  if (it.visualNovelStatus === 'playing') return t('Playing')
  return null
}
function parseISODate(s?: string): Date | null {
  if (!s) return null
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(s)
  if (!m) return null
  return new Date(parseInt(m[1], 10), m[2] ? parseInt(m[2], 10) - 1 : 0, m[3] ? parseInt(m[3], 10) : 1)
}
function parseYear(y?: string): Date | null {
  if (!y || !/^\d{4}$/.test(y.trim())) return null
  return new Date(parseInt(y, 10), 0, 1)
}
function currentProgressLine(it: Item): string | null {
  const ep = parseInt(it.episodesWatched ?? '', 10)
  const totalEp = parseInt(it.totalEpisodes ?? '', 10)
  if (!isNaN(ep) && ep > 0) return isNaN(totalEp) || totalEp <= 0 ? t('Episode {ep}', { ep: ep }) : t('Episode {ep} of {totalEp}', { ep: ep, totalEp: totalEp })
  const ch = parseInt(it.chaptersRead ?? '', 10)
  const totalCh = parseInt(it.totalChapters ?? '', 10)
  if (!isNaN(ch) && ch > 0) return isNaN(totalCh) || totalCh <= 0 ? t('Chapter {ch}', { ch: ch }) : t('Chapter {ch} of {totalCh}', { ch: ch, totalCh: totalCh })
  const pg = parseInt(it.pagesRead ?? '', 10)
  const totalPg = parseInt(it.totalPages ?? '', 10)
  if (!isNaN(pg) && pg > 0) return isNaN(totalPg) || totalPg <= 0 ? t('Page {pg}', { pg: pg }) : t('Page {pg} of {totalPg}', { pg: pg, totalPg: totalPg })
  const play = parseFloat(it.playTime ?? '')
  if (!isNaN(play) && play > 0) return `${play.toFixed(1)}h played`
  return null
}

registerHomeWidget({
  id: 'currently',
  label: t('Currently'),
  description: t('Everything you\'re actively playing / watching / reading, newest first.'),
  defaultSize: 'large',
  sizesSupported: ['medium', 'large'],
  render: (ctx, size) => {
    const rows: { item: Item; label: string }[] = []
    for (const it of ctx.items) {
      const label = inProgressLabel(it)
      if (label) rows.push({ item: it, label })
    }
    rows.sort((a, b) => recencyScore(b.item) - recencyScore(a.item))
    if (rows.length === 0) return <p className="hint">{t('Nothing in progress right now.')}</p>

    if (size === 'medium') {
      return (
        <FillGrid items={rows} minWidth={140} gap={14} rows={2} className="home-current-list">
          {({ item, label }) => (
            <button key={item.id} type="button" className="home-current-card" onClick={() => ctx.onOpenItem(item)} title={t('{title} — {label}', { title: item.title, label: label })}>
              <div className="home-current-cover">
                {item.cover
                  ? <img {...adultCover(item)} src={thumbSrc(item.cover)} alt="" loading="lazy" />
                  : <span>{item.title.charAt(0).toUpperCase()}</span>}
                <span className="home-current-badge">{label}</span>
              </div>
              <div className="home-current-title">{item.title}</div>
            </button>
          )}
        </FillGrid>
      )
    }

    const [hero, ...rest] = rows
    const heroProgress = currentProgressLine(hero.item)
    const heroCat = CATEGORIES.find((c) => c.id === hero.item.categoryId)?.label
    return (
      <div className="home-currently-hero-wrap">
        <button
          type="button"
          className="home-currently-hero"
          {...adultCover(hero.item)}
          onClick={() => ctx.onOpenItem(hero.item)}
          title={t('{title} — {label}', { title: hero.item.title, label: hero.label })}
          style={hero.item.cover ? { '--hero-cover': `url(${thumbSrc(hero.item.cover, 1080)})` } as React.CSSProperties : undefined}
        >
          <div className="home-currently-hero-bg" aria-hidden />
          <div className="home-currently-hero-cover">
            {hero.item.cover
              ? <img {...adultCover(hero.item)} src={thumbSrc(hero.item.cover)} alt="" loading="lazy" />
              : <span>{hero.item.title.charAt(0).toUpperCase()}</span>}
          </div>
          <div className="home-currently-hero-body">
            <span className="home-currently-hero-badge">{hero.label}</span>
            <div className="home-currently-hero-title">{hero.item.title}</div>
            <div className="home-currently-hero-meta">
              {heroCat && <span>{heroCat}</span>}
              {heroProgress && <><span className="home-currently-hero-dot" aria-hidden>·</span><span>{heroProgress}</span></>}
            </div>
          </div>
        </button>
        {rest.length > 0 && (
          <FillGrid items={rest} minWidth={130} gap={12} rows={1} className="home-currently-rest">
            {({ item, label }) => (
              <button key={item.id} type="button" className="home-current-card" onClick={() => ctx.onOpenItem(item)} title={t('{title} — {label}', { title: item.title, label: label })}>
                <div className="home-current-cover">
                  {item.cover
                    ? <img {...adultCover(item)} src={thumbSrc(item.cover)} alt="" loading="lazy" />
                    : <span>{item.title.charAt(0).toUpperCase()}</span>}
                  <span className="home-current-badge">{label}</span>
                </div>
                <div className="home-current-title">{item.title}</div>
              </button>
            )}
          </FillGrid>
        )}
      </div>
    )
  },
})


registerHomeWidget({
  id: 'upcoming',
  label: t('Upcoming'),
  description: t('Release / airing dates within the next 30 days.'),
  defaultSize: 'large',
  sizesSupported: ['medium', 'large'],
  render: (ctx, size) => {
    const today = new Date()
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const horizon = new Date(startOfToday); horizon.setDate(horizon.getDate() + 30)
    const out: { item: Item; date: Date; label: string }[] = []
    for (const it of ctx.items) {
      const d = parseISODate(it.releaseDate) ?? parseISODate(it.airedFrom) ?? parseYear(it.releaseYear) ?? parseYear(it.startYear)
      if (!d || d < startOfToday || d > horizon) continue
      out.push({ item: it, date: d, label: it.airedFrom && !it.releaseDate ? t('Airs from') : t('Release') })
    }
    out.sort((a, b) => a.date.getTime() - b.date.getTime())
    const cap = size === 'medium' ? 4 : 6
    const list = out.slice(0, cap)
    if (list.length === 0) return <p className="hint">{t('Nothing scheduled in the next 30 days.')}</p>
    return (
      <>
        <div className="home-upcoming-list">
          {list.map((e, i) => (
            <button key={`${e.item.id}-${i}`} type="button" className="home-upcoming-row" onClick={() => ctx.onOpenItem(e.item)}>
              <div className="home-upcoming-cover">
                {e.item.cover
                  ? <img {...adultCover(e.item)} src={thumbSrc(e.item.cover)} alt="" loading="lazy" />
                  : <span>{e.item.title.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="home-upcoming-body">
                <div className="home-upcoming-title">{e.item.title}</div>
                <div className="home-upcoming-sub">
                  {e.date.toLocaleDateString(locale(), { month: 'short', day: 'numeric', year: 'numeric' })}
                  {' · '}{e.label}
                  {' · '}{CATEGORIES.find((c) => c.id === e.item.categoryId)?.label}
                </div>
              </div>
            </button>
          ))}
        </div>
        <div style={{ marginTop: 10, textAlign: 'right' }}>
          <button type="button" className="ghost-btn" onClick={ctx.onOpenCalendar}>
            <CalendarIcon />{' '}{t('Full calendar')}
          </button>
        </div>
      </>
    )
  },
})


registerHomeWidget({
  id: 'recently-rated',
  label: t('Recently rated'),
  description: t('Items you gave 4★ or more, newest first — a personal "recently loved" strip.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const list = ctx.items
      .filter((i) => (i.rating ?? 0) >= 4)
      .sort((a, b) => recencyScore(b) - recencyScore(a))
    if (list.length === 0) return <p className="hint">{t('Rate some items ★ 4 or higher to see them here.')}</p>
    return (
      <FillGrid items={list} minWidth={140} gap={14} rows={size === 'small' ? 1 : 2} className="home-current-list">
        {(it) => (
          <button key={it.id} type="button" className="home-current-card" onClick={() => ctx.onOpenItem(it)} title={t('{title} — ★{rating}', { title: it.title, rating: it.rating })}>
            <div className="home-current-cover">
              {it.cover
                ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                : <span>{it.title.charAt(0).toUpperCase()}</span>}
              <span className="home-current-badge"><RatingText value={it.rating!} categoryId={it.categoryId} /></span>
            </div>
            <div className="home-current-title">{it.title}</div>
          </button>
        )}
      </FillGrid>
    )
  },
})

// (Library totals KPI widget was retired alongside the compact library
// chips — the sidebar already surfaces per-library counts, and the KPI
// tiles just added noise for anyone with more than a handful of
// libraries enabled.)

// Deliberately a placeholder — the feature itself isn't built yet, but
// having the widget registered validates that "new feature = drop-in
// widget" is the actual shape of the board. When 1cc lands, this file
// gets replaced with a real implementation.

// Backlog roulette. Answers "what should I actually pick next?" by
// surfacing a small random sample of items sitting in a backlog-style
// status. Reshuffles on click of the ↻ button so it isn't stuck on the
// same three every time you open Home.
function isBacklogItem(it: Item): boolean {
  if (it.gameStatus === 'backlog') return true
  if (it.watchStatus === 'plan_to_watch') return true
  if (it.seriesStatus === 'plan_to_watch') return true
  if (it.mangaStatus === 'plan_to_read') return true
  if (it.bookStatus === 'plan_to_read') return true
  if (it.visualNovelStatus === 'plan_to_play') return true
  return false
}

// eslint-disable-next-line react-refresh/only-export-components
const BacklogPickWidget = ({ ctx, size }: { ctx: import('./registry').HomeContext; size: WidgetSize }) => {
  const backlog = React.useMemo(() => ctx.items.filter(isBacklogItem), [ctx.items])
  const [seed, setSeed] = React.useState(0)
  const picks = React.useMemo(() => {
    const cap = size === 'small' ? 2 : size === 'medium' ? 3 : 5
    const pool = [...backlog]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    return pool.slice(0, cap)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backlog, seed])
  if (backlog.length === 0) return <p className="hint">{t('Nothing in a backlog status right now.')}</p>
  return (
    <div className="home-backlog-pick">
      <div className="home-backlog-head">
        <span className="hint" style={{ margin: 0 }}>{t('Random from {backlog} in your backlog', { backlog: backlog.length.toLocaleString(locale()) })}</span>
        <button
          type="button"
          className="home-backlog-reshuffle"
          onClick={() => setSeed((s) => s + 1)}
          title={t('Reshuffle')}
          aria-label={t('Reshuffle')}
        >↻</button>
      </div>
      <div className="home-backlog-list">
        {picks.map((it) => {
          const cat = CATEGORIES.find((c) => c.id === it.categoryId)?.label
          return (
            <button
              key={it.id}
              type="button"
              className="home-backlog-card"
              onClick={() => ctx.onOpenItem(it)}
              title={it.title}
            >
              <div className="home-backlog-cover">
                {it.cover
                  ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                  : <span>{it.title.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="home-backlog-body">
                <div className="home-backlog-title">{it.title}</div>
                {cat && <div className="home-backlog-cat">{cat}</div>}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

registerHomeWidget({
  id: 'pick-from-backlog',
  label: t('Pick from your backlog'),
  description: t('A shuffle of a few things sitting in a backlog / plan-to status — helps break decision paralysis.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => <BacklogPickWidget ctx={ctx} size={size} />,
})

// Weekly simulcast grid — one column per weekday with covers of
// currently-airing anime/donghua/series that have `airingDay` set. The
// "today" column gets a subtle highlight so you spot new episodes fast.
registerHomeWidget({
  id: 'weekly-airing',
  label: t('This week (airing)'),
  description: t('Anime, donghua and series that air each weekday. Missing weekdays get a placeholder — set Airs on in the editor.'),
  defaultSize: 'large',
  sizesSupported: ['medium', 'large'],
  render: (ctx, size) => {
    const AIRING_CATS = new Set(['anime', 'donghua', 'series'])
    const airing = ctx.items.filter((i) => AIRING_CATS.has(i.categoryId) && isCurrentlyAiring(i) && airingWeekday(i))
    if (airing.length === 0) return <p className="hint">{t('Nothing airing on a set weekday. Add')}{' '}<b>{t('Airs on')}</b>{' '}{t('in the anime / series editor to fill this grid.')}</p>
    const buckets = new Map<Weekday, Item[]>()
    for (const w of WEEKDAY_OPTIONS) buckets.set(w.value, [])
    for (const item of airing) buckets.get(airingWeekday(item)!)?.push(item)
    for (const list of buckets.values()) list.sort((a, b) => a.title.localeCompare(b.title))

    const todayIdx = new Date().getDay()
    const todayValue: Weekday = (['sunday','monday','tuesday','wednesday','thursday','friday','saturday'] as Weekday[])[todayIdx]
    const week = orderWeek(WEEKDAY_OPTIONS)
    const days = size === 'medium' ? week.slice(0, 4) : week
    return (
      <div className={`home-weekly-airing home-weekly-airing-${size}`}>
        {days.map((day) => {
          const list = buckets.get(day.value) ?? []
          const isToday = day.value === todayValue
          return (
            <div key={day.value} className={`home-weekly-day${isToday ? ' today' : ''}`}>
              <div className="home-weekly-day-head">
                <span className="home-weekly-day-name">{day.short}</span>
                {isToday && <span className="home-weekly-day-badge">{t('Today')}</span>}
              </div>
              {list.length === 0 ? (
                <div className="home-weekly-day-empty">—</div>
              ) : (
                <div className="home-weekly-day-list">
                  {list.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      className="home-weekly-card"
                      onClick={() => ctx.onOpenItem(it)}
                      title={it.title}
                    >
                      <div className="home-weekly-cover">
                        {it.cover
                          ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                          : <span>{it.title.charAt(0).toUpperCase()}</span>}
                      </div>
                      <div className="home-weekly-title">{it.title}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    )
  },
})

// "Continue where you left off": for each in-progress series, anime,
// manga or book, the next episode / chapter / page (utils/upNext.ts),
// with a button that marks it done. Sorted by recency.
function unitLabel(next: NextUnit): { label: string; sub?: string } {
  const label = next.unit === 'episode' ? t('Episode {next}', { next: next.number })
    : next.unit === 'chapter' ? t('Chapter {next}', { next: next.number })
    : t('Page {next}', { next: next.number })
  const sub = next.airsAt ? t('airs {date}', { date: shortDate(new Date(next.airsAt)) })
    : next.total ? t('of {total}', { total: next.total }) : undefined
  return { label, sub }
}
function doneMessage(item: Item, next: NextUnit): string {
  const vars = { title: item.title, n: next.number }
  return next.unit === 'episode' ? t('{title}: episode {n} watched.', vars)
    : next.unit === 'chapter' ? t('{title}: chapter {n} read.', vars)
    : t('{title}: page {n} read.', vars)
}

registerHomeWidget({
  id: 'continue-watching',
  label: t('Continue where you left off'),
  description: t('The next episode / chapter / page for each series, anime, manga and book you have in progress.'),
  defaultSize: 'large',
  sizesSupported: ['medium', 'large'],
  render: (ctx) => {
    const now = Date.now()
    const rows: { item: Item; unit: NextUnit; next: { label: string; sub?: string } }[] = []
    for (const it of ctx.items) {
      if (!inProgressLabel(it)) continue
      const unit = nextUnit(it, now)
      if (!unit) continue
      rows.push({ item: it, unit, next: unitLabel(unit) })
    }
    rows.sort((a, b) => recencyScore(b.item) - recencyScore(a.item))
    if (rows.length === 0) return <p className="hint">{t('Nothing with a next-unit set yet. Fill in')}{' '}<b>{t('Episodes watched')}</b> / <b>{t('Chapters read')}</b> / <b>{t('Pages read')}</b>{' '}{t('to see resumable items here.')}</p>
    return (
      <FillGrid items={rows} minWidth={240} gap={12} rows={2} stretch className="home-continue-grid">
        {({ item, unit, next }) => {
          const cat = CATEGORIES.find((c) => c.id === item.categoryId)?.label
          const doneLabel = unit.unit === 'episode' ? t('Mark episode {n} watched', { n: unit.number })
            : unit.unit === 'chapter' ? t('Mark chapter {n} read', { n: unit.number })
            : t('Mark page {n} read', { n: unit.number })
          return (
            <div key={item.id} className="home-continue-slot">
            <button
              type="button"
              className="home-continue-card"
              onClick={() => ctx.onOpenItem(item)}
              title={t('{title} — {label}{value}', { title: item.title, label: next.label, value: next.sub ? ` ${t('{sub}', { sub: next.sub })}` : '' })}
            >
              <div className="home-continue-cover">
                {item.cover
                  ? <img {...adultCover(item)} src={thumbSrc(item.cover)} alt="" loading="lazy" />
                  : <span>{item.title.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="home-continue-body">
                <div className="home-continue-title">{item.title}</div>
                <div className="home-continue-next">
                  <span className="home-continue-next-label">{next.label}</span>
                  {next.sub && <span className="home-continue-next-sub"> · {next.sub}</span>}
                </div>
                {cat && <div className="home-continue-cat">{cat}</div>}
              </div>
            </button>
            {ctx.onPatchItem && !unit.airsAt && (
              <button
                type="button"
                className="home-continue-done"
                onClick={() => ctx.onPatchItem!(item, markNextDone(unit), doneMessage(item, unit))}
                title={doneLabel}
                aria-label={doneLabel}
              ><CheckIcon size={14} /></button>
            )}
            </div>
          )
        }}
      </FillGrid>
    )
  },
})

function relativeDay(ms: number, now: number): string {
  const days = Math.max(0, Math.floor((now - ms) / (24 * 60 * 60 * 1000)))
  return days === 0 ? t('Today') : days === 1 ? t('Yesterday') : days < 30 ? t('{days}d ago', { days: days }) : shortDate(new Date(ms))
}

// eslint-disable-next-line react-refresh/only-export-components
function CoverCard({ item, badge, onOpen }: { item: Item; badge?: string; onOpen: (item: Item) => void }) {
  return (
    <button type="button" className="home-current-card" onClick={() => onOpen(item)} title={item.title}>
      <div className="home-current-cover">
        {item.cover
          ? <img {...adultCover(item)} src={thumbSrc(item.cover)} alt="" loading="lazy" />
          : <span>{item.title.charAt(0).toUpperCase()}</span>}
        {badge && <span className="home-current-badge">{badge}</span>}
      </div>
      <div className="home-current-title">{item.title}</div>
    </button>
  )
}

registerHomeWidget({
  id: 'recently-added',
  label: t('Recently added'),
  description: t('The newest items in your libraries, newest first.'),
  defaultSize: 'large',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const list = [...ctx.items].sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
    if (list.length === 0) return <p className="hint">{t('Nothing added yet.')}</p>
    const now = Date.now()
    return (
      <FillGrid items={list} minWidth={140} gap={14} rows={size === 'small' ? 1 : 2} className="home-current-list">
        {(it) => <CoverCard key={it.id} item={it} badge={relativeDay(it.createdAt, now)} onOpen={ctx.onOpenItem} />}
      </FillGrid>
    )
  },
})

registerHomeWidget({
  id: 'pinned',
  label: t('Pinned'),
  description: t('Items you pinned from the right-click menu, in the order you pinned them.'),
  defaultSize: 'large',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const list = ctx.items.filter((i) => i.pinnedAt).sort((a, b) => (a.pinnedAt ?? 0) - (b.pinnedAt ?? 0))
    if (list.length === 0) return <p className="hint">{t('Right-click any card and choose')}{' '}<b>{t('Pin to Home')}</b>{' '}{t('to keep it here.')}</p>
    return (
      <FillGrid items={list} minWidth={140} gap={14} rows={size === 'small' ? 1 : 3} className="home-current-list">
        {(it) => <CoverCard key={it.id} item={it} onOpen={ctx.onOpenItem} />}
      </FillGrid>
    )
  },
})

registerHomeWidget({
  id: 'shmup-1cc',
  label: t('Recent 1cc clears'),
  description: t('Your latest one-credit clears logged in Arcade.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  libraryFilter: false,
  render: (ctx, size) => {
    const clears = ctx.arcadeGames.flatMap((g) => g.runs
      .filter((r) => r.flags.includes('1cc'))
      .map((r) => ({ game: g, run: r })))
    if (clears.length === 0) {
      return <p className="hint">{t('Log a run with the')}{' '}<b>1cc</b>{' '}{t('flag in Arcade and it shows up here.')}</p>
    }
    clears.sort((a, b) => (b.run.date ?? '').localeCompare(a.run.date ?? ''))
    const games = new Set(clears.map((c) => c.game.id)).size
    const cap = size === 'small' ? 3 : size === 'medium' ? 5 : 8
    return (
      <div className="home-1cc">
        <div className="home-1cc-total">
          <b>{clears.length}</b>{' '}{plural(clears.length, '1cc clear across', '1cc clears across')}{' '}<b>{games}</b> {games === 1 ? 'game' : 'games'}
        </div>
        <ul className="home-1cc-list">
          {clears.slice(0, cap).map(({ game, run }) => (
            <li key={run.id}>
              <button type="button" onClick={ctx.onOpenArcade}>
                <span className="home-1cc-logo">
                  {game.logo ? <img src={game.logo} alt="" /> : <span>{(game.abbreviation || game.title).slice(0, 4)}</span>}
                </span>
                <span className="home-1cc-body">
                  <span className="home-1cc-title">{game.title}</span>
                  <span className="home-1cc-meta">
                    {[run.character, run.difficulty, run.score ? run.score.toLocaleString(locale()) : ''].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <span className="home-1cc-flags">
                  {run.flags.filter((f) => f !== '1cc').map((f) => <span key={f}>{RUN_FLAG_OPTIONS.find((o) => o.value === f)?.short ?? f}</span>)}
                </span>
                <span className="home-1cc-date">{run.date}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  },
})

// Birthdays of the characters on the gacha rosters, coming up in the next
// month. Birthdays come with each character's game data.
registerHomeWidget({
  // The id predates library characters; kept so saved layouts still find it.
  id: 'gacha-birthdays',
  label: t('Character birthdays'),
  description: t('Birthdays coming up for characters in your visual novels and on your gacha rosters.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  libraryFilter: false,
  render: (ctx, size) => {
    type Row = Birthday & { from: string; color?: string; art?: string; open: () => void }
    const fromGacha: Row[] = (ctx.gachaGames ?? []).flatMap((g) => {
      const roster = buildRoster(g)
      return upcomingBirthdays(roster.map((e) => ({ name: e.name, key: `${g.id}:${e.key}`, birthday: e.unit?.info?.birthday })), 30)
        .map((b) => {
          const e = roster.find((x) => `${g.id}:${x.key}` === b.key)
          const art = e?.unit?.portrait ?? e?.unit?.info?.portrait
          return { ...b, from: g.title, color: g.color, art: art ? thumbSrc(art) : undefined, open: () => ctx.onOpenGacha?.() }
        })
    })
    const fromLibrary: Row[] = ctx.items.flatMap((it) => {
      const chars = it.vnCharacters ?? []
      if (chars.length === 0) return []
      return upcomingBirthdays(chars.map((c) => ({ name: c.name, key: `${it.id}:${c.id}`, birthday: c.birthday })), 30)
        .map((b) => ({ ...b, from: it.title, open: () => ctx.onOpenItem(it) }))
    })
    const list = [...fromGacha, ...fromLibrary].sort((a, b) => a.inDays - b.inDays || a.name.localeCompare(b.name))
    if (list.length === 0) {
      return <p className="hint">{t('Fetch a visual novel from VNDB, or load game data for characters in Gacha, and their birthdays show up here.')}</p>
    }
    const cap = size === 'small' ? 3 : size === 'medium' ? 5 : 10
    return (
      <ul className="home-1cc-list home-birthdays">
        {list.slice(0, cap).map((b) => {
          const [m, d] = b.date.split('-').map(Number)
          return (
            <li key={b.key}>
              <button type="button" onClick={b.open}>
                <span className="home-1cc-logo home-birthday-art" style={b.color ? { borderColor: b.color } : undefined}>
                  {b.art ? <img src={b.art} alt="" /> : <span>{b.name.slice(0, 2).toUpperCase()}</span>}
                </span>
                <span className="home-1cc-body">
                  <span className="home-1cc-title">{b.name}</span>
                  <span className="home-1cc-meta">{b.from} · {new Date(2000, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })}</span>
                </span>
                <span className={b.inDays === 0 ? 'home-1cc-date home-birthday-today' : 'home-1cc-date'}>
                  {b.inDays === 0 ? t('Today') : b.inDays === 1 ? t('Tomorrow') : plural(b.inDays, 'In {n} day', 'In {n} days')}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    )
  },
})

// A row of scrapbook-style totals — no comparisons, no deltas, no
// "you did less than last month" framing (per the design note that
// insights never guilt-trip). Just current-state accumulators the
// user might feel good about glancing at.

function totalHoursLogged(items: Item[]): number {
  let mins = 0
  for (const it of items) {
    const play = parseFloat(it.playTime ?? '')
    if (!isNaN(play) && play > 0) mins += play * 60
    const mov = parseInt(it.duration ?? '', 10)
    if (!isNaN(mov) && mov > 0) mins += mov
    const epW = parseInt(it.episodesWatched ?? '', 10)
    const epDur = parseInt(it.episodeDuration ?? '', 10)
    if (!isNaN(epW) && !isNaN(epDur) && epW > 0 && epDur > 0) mins += epW * epDur
    const vnH = typeof it.vnLengthHours === 'number' ? it.vnLengthHours : parseFloat(String(it.vnLengthHours ?? ''))
    if (!isNaN(vnH) && vnH > 0 && it.visualNovelStatus === 'completed') mins += vnH * 60
  }
  return Math.round(mins / 60)
}

function finalizedThisYear(items: Item[]): number {
  const year = new Date().getFullYear()
  let n = 0
  for (const it of items) {
    if (!it.finishedAt) continue
    const y = new Date(it.finishedAt).getFullYear()
    if (y === year) n++
  }
  return n
}

registerHomeWidget({
  id: 'big-numbers',
  label: t('Big numbers'),
  description: t('Scrapbook-style totals — items in your library, hours logged, finished this year, favorites.'),
  defaultSize: 'large',
  sizesSupported: ['medium', 'large'],
  render: (ctx, size) => {
    const items = ctx.items
    const tiles = [
      { label: t('Items in your library'), value: items.length.toLocaleString(locale()) },
      { label: t('Finished this year'),    value: finalizedThisYear(items).toLocaleString(locale()) },
      { label: t('Hours logged'),          value: `${totalHoursLogged(items).toLocaleString(locale())}h` },
      { label: t('Loved (★4+)'),           value: items.filter((i) => (i.rating ?? 0) >= 4).length.toLocaleString(locale()) },
    ]
    return (
      <div className={`home-bignum-grid home-bignum-grid-${size}`}>
        {tiles.map((t) => (
          <div key={t.label} className="home-bignum-tile">
            <div className="home-bignum-value">{t.value}</div>
            <div className="home-bignum-label">{t.label}</div>
          </div>
        ))}
      </div>
    )
  },
})

// Companion to the 30-day `upcoming` widget. Same data source, tighter
// window — for users who want the "what's imminent" row instead of the
// whole month.

registerHomeWidget({
  id: 'upcoming-week',
  label: t('Upcoming this week'),
  description: t('Release / airing dates in the next 7 days.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const today = new Date()
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const horizon = new Date(start); horizon.setDate(horizon.getDate() + 7)
    const out: { item: Item; date: Date; label: string }[] = []
    for (const it of ctx.items) {
      const d = parseISODate(it.releaseDate) ?? parseISODate(it.airedFrom) ?? parseYear(it.releaseYear) ?? parseYear(it.startYear)
      if (!d || d < start || d > horizon) continue
      out.push({ item: it, date: d, label: it.airedFrom && !it.releaseDate ? t('Airs from') : t('Release') })
    }
    out.sort((a, b) => a.date.getTime() - b.date.getTime())
    const cap = size === 'small' ? 3 : size === 'medium' ? 5 : 8
    const list = out.slice(0, cap)
    if (list.length === 0) return <p className="hint">{t('Nothing scheduled this week.')}</p>
    return (
      <div className="home-upcoming-list">
        {list.map((e, i) => (
          <button key={`${e.item.id}-${i}`} type="button" className="home-upcoming-row" onClick={() => ctx.onOpenItem(e.item)}>
            <div className="home-upcoming-cover">
              {e.item.cover
                ? <img {...adultCover(e.item)} src={thumbSrc(e.item.cover)} alt="" loading="lazy" />
                : <span>{e.item.title.charAt(0).toUpperCase()}</span>}
            </div>
            <div className="home-upcoming-body">
              <div className="home-upcoming-title">{e.item.title}</div>
              <div className="home-upcoming-sub">
                {e.date.toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric' })}
                {' · '}{e.label}
              </div>
            </div>
          </button>
        ))}
      </div>
    )
  },
})

// Anime / donghua / series flagged as `airing` (or series with
// `seriesStatus === 'ongoing'`) that you've marked as watching or
// backlogged. Distinct from "upcoming" — this is stuff that's ALREADY
// running, so new episodes drop weekly.

registerHomeWidget({
  id: 'currently-airing',
  label: t('Currently airing'),
  description: t('Anime, donghua and series that are on air right now.'),
  defaultSize: 'medium',
  sizesSupported: ['medium', 'large'],
  render: (ctx, size) => {
    const airingCats = new Set(['anime', 'donghua', 'series'])
    const list = ctx.items
      .filter((i) => airingCats.has(i.categoryId))
      // Sprint I — accept items whose airingStatus is 'airing' AS WELL
      // AS items where the derived airing check passes. That covers
      // shows the user added bare (title + season + seasonYear) without
      // touching the status flag: if season+year matches the current
      // calendar quarter, the show still shows up here.
      .filter((i) => isCurrentlyAiring(i))
      .sort((a, b) => recencyScore(b) - recencyScore(a))
    if (list.length === 0) return <p className="hint">{t('Nothing airing in your library right now.')}</p>
    return (
      <FillGrid items={list} minWidth={140} gap={14} rows={size === 'medium' ? 1 : 2} className="home-current-list">
        {(it) => (
          <button key={it.id} type="button" className="home-current-card" onClick={() => ctx.onOpenItem(it)} title={it.title}>
            <div className="home-current-cover">
              {it.cover
                ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                : <span>{it.title.charAt(0).toUpperCase()}</span>}
              <span className="home-current-badge">{t('Airing')}</span>
            </div>
            <div className="home-current-title">{it.title}</div>
          </button>
        )}
      </FillGrid>
    )
  },
})

// Decorative auto-scrolling strip of covers pulled from the whole
// library. Duplicated once so the CSS marquee loop reads seamless.
// Purely visual — clicking a cover opens the item.

registerHomeWidget({
  id: 'cover-carousel',
  label: t('Cover carousel'),
  description: t('Auto-scrolling ribbon of covers from your library. Purely decorative — click any cover to open.'),
  defaultSize: 'medium',
  sizesSupported: ['medium', 'large'],
  render: (ctx) => {
    const withCover = ctx.items.filter((i) => !!i.cover)
    if (withCover.length === 0) return <p className="hint">{t('Add items with covers to fill this carousel.')}</p>
    // Deterministic shuffle so re-renders don't reshuffle mid-hover.
    const seeded = withCover.slice().sort((a, b) => (a.id > b.id ? 1 : -1))
    const strip = seeded.slice(0, 40)
    // Duplicate so the marquee has enough content to loop seamlessly.
    const doubled = [...strip, ...strip]
    return (
      <div className="home-carousel">
        <div className="home-carousel-track">
          {doubled.map((it, i) => (
            <button
              key={`${it.id}-${i}`}
              type="button"
              className="home-carousel-cover"
              onClick={() => ctx.onOpenItem(it)}
              title={it.title}
            >
              <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      </div>
    )
  },
})

// Anniversary flashback: items you finished on today's month + day in
// past years. Groups by "N year(s) ago". Reads `finishedAt` (ISO
// yyyy-mm-dd) — anything without a date is skipped, and if nothing
// matches at all the widget hides itself rather than nag with an
// "you haven't finished anything on this day" empty state. Fully
// respects the no-guilt rule: no comparisons, no counters, no
// "start something today".

interface AnniversaryHit { item: Item; year: number; yearsAgo: number }

function collectAnniversaries(items: Item[], now: Date): AnniversaryHit[] {
  const thisYear = now.getFullYear()
  const m = now.getMonth() + 1
  const d = now.getDate()
  const hits: AnniversaryHit[] = []
  for (const it of items) {
    if (!it.finishedAt) continue
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(it.finishedAt)
    if (!match) continue
    const yr = parseInt(match[1], 10)
    const mo = parseInt(match[2], 10)
    const day = parseInt(match[3], 10)
    if (mo !== m || day !== d) continue
    const yearsAgo = thisYear - yr
    if (yearsAgo <= 0) continue
    hits.push({ item: it, year: yr, yearsAgo })
  }
  // Sort by yearsAgo ascending, then by rating desc so best-loved stuff
  // wins the tiebreak within the same year bucket.
  hits.sort((a, b) => a.yearsAgo - b.yearsAgo || (b.item.rating ?? 0) - (a.item.rating ?? 0))
  return hits
}

registerHomeWidget({
  id: 'on-this-day',
  label: t('On this day'),
  description: t('Items you finished on today\'s date in past years. Hides itself when there\'s nothing to show.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const now = new Date()
    const hits = collectAnniversaries(ctx.items, now)
    if (hits.length === 0) return null
    const cap = size === 'small' ? 3 : size === 'medium' ? 6 : 12
    const list = hits.slice(0, cap)
    // Group by yearsAgo so the reader sees "1 year ago: X" then "5
    // years ago: Y" instead of a flat list they have to squint at.
    const groups = new Map<number, AnniversaryHit[]>()
    for (const h of list) {
      const g = groups.get(h.yearsAgo) ?? []
      g.push(h); groups.set(h.yearsAgo, g)
    }
    const orderedGroups = Array.from(groups.entries()).sort(([a], [b]) => a - b)
    return (
      <div className="home-on-this-day">
        {orderedGroups.map(([yearsAgo, entries]) => (
          <div key={yearsAgo} className="home-on-this-day-group">
            <div className="home-on-this-day-header">
              <span className="home-on-this-day-when">
                {yearsAgo === 1 ? t('One year ago') : t('{yearsAgo} years ago', { yearsAgo: yearsAgo })}
              </span>
              <span className="home-on-this-day-year">{now.getFullYear() - yearsAgo}</span>
            </div>
            <div className="home-on-this-day-rows">
              {entries.map((h) => {
                const cat = CATEGORIES.find((c) => c.id === h.item.categoryId)
                return (
                  <button
                    key={h.item.id}
                    type="button"
                    className="home-on-this-day-row"
                    onClick={() => ctx.onOpenItem(h.item)}
                    title={h.item.title}
                  >
                    <div className="home-on-this-day-cover">
                      {h.item.cover
                        ? <img {...adultCover(h.item)} src={thumbSrc(h.item.cover)} alt="" loading="lazy" />
                        : <span>{h.item.title.charAt(0).toUpperCase()}</span>}
                    </div>
                    <div className="home-on-this-day-body">
                      <div className="home-on-this-day-title">{h.item.title}</div>
                      <div className="home-on-this-day-sub">
                        {cat?.label ?? h.item.categoryId}
                        {typeof h.item.rating === 'number' && h.item.rating > 0 && (
                          <>{' · '}<span className="home-on-this-day-rating"><RatingText value={h.item.rating} categoryId={h.item.categoryId} /></span></>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    )
  },
})


// Rating spread — small horizontal bar chart showing how many items you
// rated per star bucket. Buckets are floor(rating) so ★4.5 lands in the
// ★4 column. Purely informational, no comparisons across time.
registerHomeWidget({
  id: 'rating-spread',
  label: t('Rating spread'),
  description: t('A quick bar chart of how many items you rated at each star level.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx) => {
    const buckets = [0, 0, 0, 0, 0]
    for (const it of ctx.items) {
      const r = it.rating ?? 0
      if (r <= 0) continue
      const idx = Math.min(4, Math.max(0, Math.floor(r) - 1))
      buckets[idx]++
    }
    const total = buckets.reduce((a, b) => a + b, 0)
    if (total === 0) return <p className="hint">{t('Rate some items to fill in the spread.')}</p>
    const max = Math.max(...buckets, 1)
    return (
      <div className="home-rating-spread">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = buckets[star - 1]
          const pct = (count / max) * 100
          return (
            <div key={star} className="home-rating-row">
              <span className="home-rating-star">
                {'★'.repeat(star)}<span className="home-rating-star-dim">{'★'.repeat(5 - star)}</span>
              </span>
              <div className="home-rating-track">
                <div className="home-rating-bar" style={{ width: `${pct}%` }} />
              </div>
              <span className="home-rating-count">{count.toLocaleString(locale())}</span>
            </div>
          )
        })}
        <div className="home-rating-footer">{t('{total} rated', { total: total.toLocaleString(locale()) })}</div>
      </div>
    )
  },
})

// Finished this week — items completed / finished within the last 7 days,
// oldest first so today lands at the bottom (chronological reading).
registerHomeWidget({
  id: 'finished-this-week',
  label: t('Finished this week'),
  description: t('Items you finished in the last 7 days.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => {
    const now = Date.now()
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000
    const rows: { item: Item; when: number }[] = []
    for (const it of ctx.items) {
      if (!it.finishedAt) continue
      const t = new Date(it.finishedAt).getTime()
      if (isNaN(t) || t < weekAgo || t > now + 24 * 60 * 60 * 1000) continue
      rows.push({ item: it, when: t })
    }
    rows.sort((a, b) => b.when - a.when)
    if (rows.length === 0) return <p className="hint">{t('Nothing marked finished in the last 7 days.')}</p>
    return (
      <FillGrid items={rows} minWidth={140} gap={14} rows={size === 'small' ? 1 : 2} className="home-current-list">
        {({ item, when }) => {
          const d = new Date(when)
          const relDays = Math.max(0, Math.round((now - when) / (24 * 60 * 60 * 1000)))
          const rel = relDays === 0 ? t('Today') : relDays === 1 ? t('Yesterday') : t('{relDays}d ago', { relDays: relDays })
          return (
            <button key={item.id} type="button" className="home-current-card" onClick={() => ctx.onOpenItem(item)} title={t('{title} — {d}', { title: item.title, d: shortDate(d) })}>
              <div className="home-current-cover">
                {item.cover
                  ? <img {...adultCover(item)} src={thumbSrc(item.cover)} alt="" loading="lazy" />
                  : <span>{item.title.charAt(0).toUpperCase()}</span>}
                <span className="home-current-badge">{rel}</span>
              </div>
              <div className="home-current-title">{item.title}</div>
            </button>
          )
        }}
      </FillGrid>
    )
  },
})

// Top of the year (so far) — highlights ★4+ items you finished this
// calendar year. Sorted rating-first, then by recency so the strongest
// picks lead. Hides itself entirely if nothing qualifies yet.
registerHomeWidget({
  id: 'top-of-year',
  label: t('Top of the year (so far)'),
  description: t('Items you rated ★4+ and finished this year. Hides itself when the list is empty.'),
  defaultSize: 'medium',
  sizesSupported: ['medium', 'large'],
  render: (ctx) => {
    const year = new Date().getFullYear()
    const rows = ctx.items.filter((it) => {
      if ((it.rating ?? 0) < 4) return false
      if (!it.finishedAt) return false
      return new Date(it.finishedAt).getFullYear() === year
    })
    if (rows.length === 0) return null
    rows.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || recencyScore(b) - recencyScore(a))
    return (
      <FillGrid items={rows} minWidth={140} gap={14} rows={2} className="home-current-list">
        {(it) => (
          <button key={it.id} type="button" className="home-current-card" onClick={() => ctx.onOpenItem(it)} title={t('{title} — ★{rating}', { title: it.title, rating: it.rating })}>
            <div className="home-current-cover">
              {it.cover
                ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                : <span>{it.title.charAt(0).toUpperCase()}</span>}
              <span className="home-current-badge"><RatingText value={it.rating!} categoryId={it.categoryId} /></span>
            </div>
            <div className="home-current-title">{it.title}</div>
          </button>
        )}
      </FillGrid>
    )
  },
})

// Random from favorites — same shuffle mechanic as "Pick from your backlog"
// but scoped to ★5 items. A rediscovery widget: "you loved this, did you
// forget about it?".
// eslint-disable-next-line react-refresh/only-export-components
const FavoritesShuffleWidget = ({ ctx, size }: { ctx: import('./registry').HomeContext; size: WidgetSize }) => {
  const favorites = React.useMemo(() => ctx.items.filter((i) => (i.rating ?? 0) >= 5), [ctx.items])
  const [seed, setSeed] = React.useState(0)
  const picks = React.useMemo(() => {
    const cap = size === 'small' ? 2 : size === 'medium' ? 3 : 5
    const pool = [...favorites]
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[pool[i], pool[j]] = [pool[j], pool[i]]
    }
    return pool.slice(0, cap)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, seed])
  if (favorites.length === 0) return <p className="hint">{t('Rate some items ★ 5 to build a favorites pool.')}</p>
  return (
    <div className="home-backlog-pick">
      <div className="home-backlog-head">
        <span className="hint" style={{ margin: 0 }}>{t('Random from {favorites} ★5 favorites', { favorites: favorites.length.toLocaleString(locale()) })}</span>
        <button
          type="button"
          className="home-backlog-reshuffle"
          onClick={() => setSeed((s) => s + 1)}
          title={t('Reshuffle')}
          aria-label={t('Reshuffle')}
        >↻</button>
      </div>
      <div className="home-backlog-list">
        {picks.map((it) => {
          const cat = CATEGORIES.find((c) => c.id === it.categoryId)?.label
          return (
            <button
              key={it.id}
              type="button"
              className="home-backlog-card"
              onClick={() => ctx.onOpenItem(it)}
              title={it.title}
            >
              <div className="home-backlog-cover">
                {it.cover
                  ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                  : <span>{it.title.charAt(0).toUpperCase()}</span>}
              </div>
              <div className="home-backlog-body">
                <div className="home-backlog-title">{it.title}</div>
                {cat && <div className="home-backlog-cat">{cat}</div>}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

registerHomeWidget({
  id: 'random-favorites',
  label: t('Random from favorites'),
  description: t('A shuffle of a few things you rated ★5 — rediscovery, not shame.'),
  defaultSize: 'medium',
  sizesSupported: ['small', 'medium', 'large'],
  render: (ctx, size) => <FavoritesShuffleWidget ctx={ctx} size={size} />,
})

// Genre spotlight — top 5 genres by count across the whole library, with
// a mini cover strip per genre so the row reads more like a magazine
// than a bar chart.
registerHomeWidget({
  id: 'genre-spotlight',
  label: t('Genre spotlight'),
  description: t('Your top 5 genres by count, with a mini cover strip of items in each.'),
  defaultSize: 'medium',
  sizesSupported: ['medium', 'large'],
  render: (ctx) => {
    const bucket = new Map<string, Item[]>()
    for (const it of ctx.items) {
      if (!it.genres) continue
      for (const g of it.genres) {
        const key = g.trim()
        if (!key) continue
        const list = bucket.get(key) ?? []
        list.push(it); bucket.set(key, list)
      }
    }
    if (bucket.size === 0) return <p className="hint">{t('Add genres to items to see spotlights here.')}</p>
    const top = Array.from(bucket.entries())
      .sort(([, a], [, b]) => b.length - a.length)
      .slice(0, 5)
    return (
      <div className="home-genre-spotlight">
        {top.map(([genre, list]) => {
          const covers = list.slice().sort((a, b) => recencyScore(b) - recencyScore(a)).slice(0, 5)
          return (
            <div key={genre} className="home-genre-row">
              <div className="home-genre-meta">
                <div className="home-genre-name">{genre}</div>
                <div className="home-genre-count">{list.length.toLocaleString(locale())}</div>
              </div>
              <div className="home-genre-covers">
                {covers.map((it) => (
                  <button
                    key={it.id}
                    type="button"
                    className="home-genre-cover"
                    onClick={() => ctx.onOpenItem(it)}
                    title={it.title}
                  >
                    {it.cover
                      ? <img {...adultCover(it)} src={thumbSrc(it.cover)} alt="" loading="lazy" />
                      : <span>{it.title.charAt(0).toUpperCase()}</span>}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    )
  },
})

registerHomeWidget({
  id: 'empty-hint',
  label: t('Empty board hint'),
  description: t('Shown when the layout has no widgets — points to Edit layout.'),
  defaultSize: 'large',
  sizesSupported: ['large'],
  libraryFilter: false,
  render: () => (
    <div className="home-empty-hint">
      <h3>{t('Your home board is empty.')}</h3>
      <p>{t('Click')}{' '}<b>{t('Edit layout')}</b>{' '}{t('above to add widgets — libraries, upcoming releases, recently rated, and more.')}</p>
    </div>
  ),
})

// Ensure `WidgetSize` is imported at type-level even if no runtime use.
export type { WidgetSize }
