// Upcoming-releases view. Reads date fields off every item and renders
// a "Coming up" list plus a paginated month grid. No network calls.

import { useEffect, useMemo, useState } from 'react'
import { adultCover } from './utils/adultContent'
import type { Item } from './types'
import { thumbSrc } from './types'
import { CATEGORIES } from './categories'
import { CalendarIcon, GridIcon, ListIcon } from './icons'
import type { PluginPageMeta } from './plugins/registry'
import { locale, t } from './i18n'
import { leadingBlanks, orderWeek } from './utils/datePrefs'

interface Props {
  items: Item[]
  onNavigate: (item: Item) => void
  setPageMeta: (meta: PluginPageMeta | null) => void
}

type Entry = {
  item: Item
  date: Date
  label: string
  source: 'release' | 'aired' | 'episode'
  // For per-episode entries: which episode number this event covers.
  episodeNumber?: number
}

function parseISODate(s?: string): Date | null {
  if (!s) return null
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(s)
  if (!m) return null
  const y = parseInt(m[1], 10)
  const mo = m[2] ? parseInt(m[2], 10) - 1 : 0
  const d = m[3] ? parseInt(m[3], 10) : 1
  const dt = new Date(y, mo, d)
  return Number.isNaN(dt.getTime()) ? null : dt
}

function parseYear(y?: string): Date | null {
  if (!y || !/^\d{4}$/.test(y.trim())) return null
  return new Date(parseInt(y, 10), 0, 1)
}

// 0 = Sunday to match JS Date.getDay().
const WEEKDAY_INDEX: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6,
}

// Roll `base` forward to the next occurrence of `weekdayIndex`. Copy.
function nextWeekday(base: Date, weekdayIndex: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  const delta = (weekdayIndex - d.getDay() + 7) % 7
  d.setDate(d.getDate() + delta)
  return d
}

// Episodes from the exact next air date AniList or TMDb reported,
// repeated weekly. TMDb only knows the next one, so series stop there.
function scheduledEpisodes(it: Item, next: NonNullable<Item['nextAiring']>, startOfToday: Date): Entry[] {
  const out: Entry[] = []
  const total = parseInt(it.totalEpisodes ?? '', 10)
  const weekly = it.categoryId !== 'series'
  const hardCap = new Date(startOfToday); hardCap.setFullYear(hardCap.getFullYear() + 1)
  const first = new Date(next.airingAt * 1000)
  for (let k = 0; k < 60; k++) {
    const episode = next.episode + k
    if (Number.isFinite(total) && total > 0 && episode > total) break
    const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 7 * k, first.getHours(), first.getMinutes())
    if (date > hardCap) break
    const name = next.season ? t('S{season}E{episode}', { season: next.season, episode: episode }) : t('Episode {episode}', { episode: episode })
    const time = next.dateOnly ? '' : ` · ${date.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}`
    out.push({ item: it, date, label: t('{name}{time}', { name: name, time: time }), source: 'episode', episodeNumber: episode })
    if (!weekly) break
  }
  return out
}

// Capped at 60 events per item so long-runners (Detective Conan…)
// don't dump hundreds of years of weekly events into the calendar.
function collectEpisodeEntries(items: Item[], today: Date): Entry[] {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const out: Entry[] = []
  const MAX_PER_ITEM = 60

  for (const it of items) {
    const isAnimeLike = it.categoryId === 'anime' || it.categoryId === 'donghua'
    const isSeries = it.categoryId === 'series'
    if (!isAnimeLike && !isSeries) continue

    const next = it.nextAiring
    if (next && next.airingAt * 1000 >= startOfToday.getTime()) {
      out.push(...scheduledEpisodes(it, next, startOfToday))
      continue
    }

    // Only currently-airing items. Anime uses airingStatus; series has
    // no equivalent enum, so fall back to seriesStatus === 'watching'
    // + no airedTo (still ongoing).
    const airing = isAnimeLike
      ? it.airingStatus === 'airing'
      : it.seriesStatus === 'watching' && !it.airedTo && it.seriesFormat !== 'ended'
    if (!airing) continue

    // Weekday: prefer airingDay explicit; else derive from airedFrom.
    const airedFromDate = parseISODate(it.airedFrom)
    let weekday: number | null = null
    if (it.airingDay && WEEKDAY_INDEX[it.airingDay] !== undefined) {
      weekday = WEEKDAY_INDEX[it.airingDay]
    } else if (airedFromDate) {
      weekday = airedFromDate.getDay()
    }
    if (weekday === null) continue

    // Starting date: airedFrom + (episodesWatched * 7d) if we know
    // both — that keeps episode numbers in sync with the calendar. If
    // we only know today, roll forward from today.
    const alreadyWatched = parseInt(it.episodesWatched ?? '0', 10) || 0
    let cursor: Date
    let episodeNumber: number
    if (airedFromDate) {
      const from = new Date(airedFromDate)
      // Skip the ones the user already watched. Episode 1 lives on
      // airedFrom, episode N on airedFrom + (N-1)*7 days.
      from.setDate(from.getDate() + alreadyWatched * 7)
      cursor = nextWeekday(from, weekday)
      episodeNumber = alreadyWatched + 1
    } else {
      cursor = nextWeekday(startOfToday, weekday)
      episodeNumber = alreadyWatched + 1
    }
    // If the earliest projected event is in the past, roll forward to
    // this week's episode so we don't spam the calendar with catch-up
    // entries the user obviously missed.
    while (cursor < startOfToday) {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7)
      episodeNumber += 1
    }

    const total = parseInt(it.totalEpisodes ?? '', 10)
    const airedToDate = parseISODate(it.airedTo)
    const hardCap = new Date(startOfToday); hardCap.setFullYear(hardCap.getFullYear() + 1)

    let emitted = 0
    while (emitted < MAX_PER_ITEM) {
      if (airedToDate && cursor > airedToDate) break
      if (cursor > hardCap && !total) break
      if (Number.isFinite(total) && total > 0 && episodeNumber > total) break
      out.push({
        item: it,
        date: new Date(cursor),
        label: t('Episode {episodeNumber}', { episodeNumber: episodeNumber }),
        source: 'episode',
        episodeNumber,
      })
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7)
      episodeNumber += 1
      emitted += 1
    }
  }
  return out
}

// `startDate` is the personal "I started this" marker — excluded here
// because it isn't a public release date.
function collectEntries(items: Item[], today: Date): Entry[] {
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const out: Entry[] = []
  for (const it of items) {
    const push = (d: Date | null, label: string, source: Entry['source']) => {
      if (!d || d < startOfToday) return
      out.push({ item: it, date: d, label, source })
    }
    // Prefer the most-precise date the item carries. releaseDate covers
    // games/movies/music-albums/books; airedFrom covers anime/donghua/series;
    // releaseYear + startYear are year-only fallbacks for older entries.
    push(parseISODate(it.releaseDate), t('Release'), 'release')
    push(parseISODate(it.airedFrom), t('Airs from'), 'aired')
    // Only fall back to releaseYear if there's no releaseDate (avoid dup).
    if (!it.releaseDate) push(parseYear(it.releaseYear), t('Release'), 'release')
    if (!it.airedFrom && !it.releaseDate) push(parseYear(it.startYear), t('Starts airing'), 'aired')
  }
  // Dedup: same item + same date + same source is redundant.
  const seen = new Set<string>()
  return out.filter((e) => {
    const key = `${e.item.id}-${e.date.toISOString().slice(0, 10)}-${e.source}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).sort((a, b) => a.date.getTime() - b.date.getTime())
}

function fmtMonthYear(d: Date): string {
  return d.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })
}

// Whole-day VEVENTs keyed by item id + source so re-imports dedupe
// cleanly. CATEGORIES lets Google / Outlook color-code by library.
function toICS(entries: Entry[]): string {
  const dt = (d: Date) => d.getFullYear().toString().padStart(4, '0') + (d.getMonth() + 1).toString().padStart(2, '0') + d.getDate().toString().padStart(2, '0')
  const now = new Date()
  const dtstamp = `${dt(now)}T000000Z`
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Omnio//Release Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Omnio Releases',
  ]
  for (const e of entries) {
    const end = new Date(e.date); end.setDate(end.getDate() + 1)
    // Episode UIDs carry the number so multiple weekly events don't
    // collide when re-imported. Release/aired UIDs stay stable across
    // exports so re-imports overwrite instead of duplicate.
    const uidTail = e.source === 'episode' && e.episodeNumber
      ? `${e.source}-${e.episodeNumber}`
      : e.source
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.item.id}-${uidTail}@omnio.local`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART;VALUE=DATE:${dt(e.date)}`,
      `DTEND;VALUE=DATE:${dt(end)}`,
      `SUMMARY:${esc(e.item.title)} — ${esc(e.label)}`,
      `CATEGORIES:${esc(e.item.categoryId)}`,
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

function downloadFile(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function fmtDay(d: Date): string {
  return d.toLocaleDateString(locale(), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
}
function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()
}
function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate()
}

export default function ReleaseCalendar({ items, onNavigate, setPageMeta }: Props) {
  const today = useMemo(() => new Date(), [])
  const [monthCursor, setMonthCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [comingLayout, setComingLayout] = useState<'list' | 'grid'>('list')
  // ICS exports include per-episode events when this is on. Also folds
  // the projected episode dates into the in-app view so the user can see
  // what's about to hit their calendar. Off by default so the release
  // list stays focused on macro dates.
  const [includeEpisodes, setIncludeEpisodes] = useState(false)

  const filteredItems = useMemo(
    () => (categoryFilter ? items.filter((i) => i.categoryId === categoryFilter) : items),
    [items, categoryFilter],
  )
  const entries = useMemo(() => {
    const base = collectEntries(filteredItems, today)
    if (!includeEpisodes) return base
    return base
      .concat(collectEpisodeEntries(filteredItems, today))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
  }, [filteredItems, today, includeEpisodes])
  const monthEntries = useMemo(() => entries.filter((e) => isSameMonth(e.date, monthCursor)), [entries, monthCursor])

  // Group month entries by day-of-month for grid rendering.
  const byDay = useMemo(() => {
    const map = new Map<number, Entry[]>()
    for (const e of monthEntries) {
      const d = e.date.getDate()
      if (!map.has(d)) map.set(d, [])
      map.get(d)!.push(e)
    }
    return map
  }, [monthEntries])

  const days = daysInMonth(monthCursor.getFullYear(), monthCursor.getMonth())
  const firstDayWeekday = leadingBlanks(new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1))

  const prevMonth = () => setMonthCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))
  const nextMonth = () => setMonthCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))
  const jumpToday = () => setMonthCursor(new Date(today.getFullYear(), today.getMonth(), 1))

  const upcoming = entries.slice(0, 20)

  // Title, count, library filter, per-episode toggle and export live in
  // the app's top bar.
  useEffect(() => {
    setPageMeta({
      icon: <CalendarIcon />,
      title: t('Release calendar'),
      count: { n: entries.length, unit: 'upcoming' },
      actions: (
        <div className="ctl">
          <select className="ctl-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label={t('Library')}>
            <option value="">{t('All libraries')}</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <button
            type="button"
            className={`icon-btn text${includeEpisodes ? ' on' : ''}`}
            aria-pressed={includeEpisodes}
            onClick={() => setIncludeEpisodes((v) => !v)}
            title={t('Add one event per upcoming episode for currently-airing anime and series')}
          >{t('{value}Per-episode', { value: includeEpisodes ? '✓ ' : '' })}</button>
          <button
            type="button"
            className="secondary-btn"
            disabled={entries.length === 0}
            onClick={() => downloadFile('omnio-releases.ics', 'text/calendar', toICS(entries))}
            title={t('Download an iCal file you can import into Google Calendar, Outlook, Apple Calendar, etc.')}
          >{t('↓ Export .ics')}</button>
        </div>
      ),
    })
  }, [entries, categoryFilter, includeEpisodes, setPageMeta])

  return (
    <div className="release-calendar">
      <div className="content-scroll">
        <div className="release-calendar-cols" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 3fr)', gap: 24, alignItems: 'start' }}>

          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h2 className="page-section-title">{t('Coming up next')}</h2>
              <div className="seg">
                <button className={comingLayout === 'list' ? 'on' : ''} onClick={() => setComingLayout('list')}><ListIcon size={14} />{t('List')}</button>
                <button className={comingLayout === 'grid' ? 'on' : ''} onClick={() => setComingLayout('grid')}><GridIcon size={14} />{t('Grid')}</button>
              </div>
            </div>
            {upcoming.length === 0 ? (
              <p className="hint">{t('Nothing on the horizon. Add items with future')}{' '}<code>{t('releaseDate')}</code>, <code>{t('airedFrom')}</code>, <code>{t('releaseYear')}</code> {t('or')} <code>{t('startYear')}</code>{' '}{t('and they\'ll show up here.')}</p>
            ) : comingLayout === 'grid' ? (
              // Grid mode: cover-first cards laid out on an auto-fill grid.
              // Same click target as the list rows so tap-to-open still works.
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
                {upcoming.map((e, i) => {
                  const cover = thumbSrc(e.item.cover)
                  const category = CATEGORIES.find((c) => c.id === e.item.categoryId)
                  return (
                    <button
                      key={`${e.item.id}-${e.source}-${i}`}
                      type="button"
                      onClick={() => onNavigate(e.item)}
                      style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 0, background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text)', textAlign: 'left' }}
                    >
                      <div style={{ aspectRatio: '2/3', background: 'var(--surface-3)', borderRadius: 6, overflow: 'hidden', border: '1px solid var(--border)' }}>
                        {cover
                          ? <img {...adultCover(e.item)} src={cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-dim)', fontFamily: 'var(--font-display)', fontSize: 32 }}>{e.item.title.charAt(0).toUpperCase()}</div>}
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{e.item.title}</div>
                      <div className="hint" style={{ margin: 0, fontSize: 11, lineHeight: 1.3 }}>
                        <div>{fmtDay(e.date)}</div>
                        <div>{e.label}{category ? ` ${t('· {label}', { label: category.label })}` : ''}</div>
                      </div>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {upcoming.map((e, i) => {
                  const cover = thumbSrc(e.item.cover)
                  const category = CATEGORIES.find((c) => c.id === e.item.categoryId)
                  return (
                    <button
                      key={`${e.item.id}-${e.source}-${i}`}
                      type="button"
                      onClick={() => onNavigate(e.item)}
                      style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 10, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', textAlign: 'left', cursor: 'pointer', color: 'var(--text)' }}
                    >
                      <div style={{ width: 44, height: 60, flex: '0 0 auto', background: 'var(--surface-3)', borderRadius: 4, overflow: 'hidden' }}>
                        {cover && <img {...adultCover(e.item)} src={cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{e.item.title}</div>
                        <div className="hint" style={{ margin: 0, fontSize: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
                          <span>{fmtDay(e.date)}</span>
                          <span>·</span>
                          <span>{e.label}</span>
                          {category && <><span>·</span><span>{category.label}</span></>}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </section>

          <section>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <h2 className="page-section-title">{fmtMonthYear(monthCursor)}</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="secondary-btn" onClick={prevMonth} aria-label={t('Previous month')}>←</button>
                <button type="button" className="secondary-btn" onClick={jumpToday}>{t('Today')}</button>
                <button type="button" className="secondary-btn" onClick={nextMonth} aria-label={t('Next month')}>→</button>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {orderWeek([t('Mon'), t('Tue'), t('Wed'), t('Thu'), t('Fri'), t('Sat'), t('Sun')]).map((w) => (
                <div key={w} style={{ fontSize: 11, textAlign: 'center', color: 'var(--text-dim)', padding: '4px 0', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{w}</div>
              ))}
              {Array.from({ length: firstDayWeekday }).map((_, i) => (
                <div key={`pad-${i}`} />
              ))}
              {Array.from({ length: days }).map((_, i) => {
                const day = i + 1
                const entriesOn = byDay.get(day) ?? []
                const isToday = today.getFullYear() === monthCursor.getFullYear() && today.getMonth() === monthCursor.getMonth() && today.getDate() === day
                return (
                  <div
                    key={day}
                    style={{
                      minHeight: 70,
                      padding: 6,
                      background: entriesOn.length > 0 ? 'var(--surface-2)' : 'transparent',
                      border: `1px solid ${isToday ? 'var(--accent)' : 'var(--border)'}`,
                      borderRadius: 4,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: isToday ? 'var(--accent)' : 'var(--text-dim)' }}>{day}</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {entriesOn.slice(0, 3).map((e, k) => (
                        <button
                          key={`${e.item.id}-${k}`}
                          type="button"
                          onClick={() => onNavigate(e.item)}
                          title={t('{title} · {label}', { title: e.item.title, label: e.label })}
                          style={{
                            fontSize: 11,
                            padding: '2px 4px',
                            background: 'var(--accent)',
                            color: '#000',
                            border: 'none',
                            borderRadius: 3,
                            cursor: 'pointer',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            textAlign: 'left',
                          }}
                        >{e.item.title}</button>
                      ))}
                      {entriesOn.length > 3 && (
                        <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>{t('+{entriesOn} more', { entriesOn: entriesOn.length - 3 })}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

        </div>
      </div>
    </div>
  )
}
