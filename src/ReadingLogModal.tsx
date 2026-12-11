// Reading log across every book: time read each day of the last month,
// totals by month, and each book's time and pace. A record of what you
// read, never a target: no goals, streaks or comparisons.

import { useMemo } from 'react'
import type { AnyItem, ReadingSession } from './types'
import { t } from './i18n'
import { formatMinutes, sessionStats } from './utils/ereader'
import { assetSrc } from './types'

interface Props {
  items: AnyItem[]
  onOpenItem: (item: AnyItem) => void
  onClose: () => void
}

const DAYS = 30
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function ReadingLogModal({ items, onOpenItem, onClose }: Props) {
  const books = useMemo(() => items.filter((i) => i.categoryId === 'libros' && i.readingSessions?.length), [items])
  const all = useMemo(() => books.flatMap((b) => b.readingSessions ?? []), [books])
  const overall = sessionStats(all)

  const lastDays = useMemo(() => {
    const byDay = new Map<string, number>()
    for (const s of all) if (!s.total) byDay.set(s.date, (byDay.get(s.date) ?? 0) + s.minutes)
    const out: { date: string; minutes: number }[] = []
    const d = new Date()
    for (let i = DAYS - 1; i >= 0; i--) {
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate() - i)
      out.push({ date: iso(day), minutes: byDay.get(iso(day)) ?? 0 })
    }
    return out
  }, [all])
  const peak = Math.max(1, ...lastDays.map((d) => d.minutes))

  const months = useMemo(() => {
    const m = new Map<string, ReadingSession[]>()
    for (const s of all) m.set(s.date.slice(0, 7), [...(m.get(s.date.slice(0, 7)) ?? []), s])
    return [...m.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([ym, list]) => ({ ym, stats: sessionStats(list), pages: list.reduce((n, s) => n + (s.pages ?? 0), 0) }))
  }, [all])
  const monthName = (ym: string) => new Date(`${ym}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const lastOf = (b: AnyItem) => (b.readingSessions ?? []).reduce((m, s) => (s.date > m ? s.date : m), '')
  const byRecent = [...books].sort((a, b) => lastOf(b).localeCompare(lastOf(a)))

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 780, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Reading log')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {books.length === 0 ? (
            <p className="hint">{t('Log reading sessions in a book (Edit → Reading progress), or sync them from Kobo or KOReader, and they show up here.')}</p>
          ) : (
            <>
              <p className="reading-sessions-stats">
                <span><strong>{formatMinutes(overall.minutes)}</strong> {t('in total')}</span>
                {overall.pagesPerDay != null && <span><strong>{overall.pagesPerDay}</strong> {t('pages a day')}</span>}
                {overall.pagesPerHour != null && <span><strong>{overall.pagesPerHour}</strong> {t('pages an hour')}</span>}
              </p>
              <h3 className="reading-log-heading">{t('Last 30 days')}</h3>
              <div className="reading-log-bars" role="img" aria-label={t('Minutes read each day of the last 30 days')}>
                {lastDays.map((d) => (
                  <span key={d.date} title={`${d.date}: ${d.minutes ? formatMinutes(d.minutes) : '—'}`} style={{ height: `${Math.max(2, (d.minutes / peak) * 100)}%` }} className={d.minutes ? 'on' : ''} />
                ))}
              </div>
              <h3 className="reading-log-heading">{t('By month')}</h3>
              <ul className="reading-log-months">
                {months.map((m) => (
                  <li key={m.ym}>
                    <span style={{ textTransform: 'capitalize' }}>{monthName(m.ym)}</span>
                    <strong>{formatMinutes(m.stats.minutes)}</strong>
                    <span className="hint">{m.pages ? t('{n} pages', { n: m.pages }) : ''}</span>
                  </li>
                ))}
              </ul>
              <h3 className="reading-log-heading">{t('Books')}</h3>
              <ul className="record-list">
                {byRecent.map((b) => {
                  const s = sessionStats(b.readingSessions)
                  return (
                    <li key={b.id}>
                      {b.cover ? <img src={assetSrc(b.cover)} alt="" /> : <span className="record-cover" />}
                      <button type="button" className="link-btn record-what" onClick={() => { onClose(); onOpenItem(b) }}>
                        <strong>{b.title}</strong>
                        <span className="hint">{b.authors?.join(', ')}</span>
                      </button>
                      <span className="record-price">
                        {formatMinutes(s.minutes)}
                        <span className="hint">{s.pagesPerHour ? t('{n} pages an hour', { n: s.pagesPerHour }) : ''}</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
