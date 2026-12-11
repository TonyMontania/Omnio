// Reading sessions of a book: the day, how long and, if you like, how
// many pages. Only a log: totals and pace, never goals or streaks.
// Sessions from Kobo and KOReader show where they came from.

import { useState } from 'react'
import type { ReadingSession } from '../../types'
import { t } from '../../i18n'
import { formatDay } from '../../utils/format'
import { formatMinutes, sessionStats } from '../../utils/ereader'
import { TrashIcon } from '../../icons'

interface Props {
  sessions: ReadingSession[]
  onChange: (next: ReadingSession[]) => void
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function ReadingSessionsEditor({ sessions, onChange }: Props) {
  const [date, setDate] = useState(today)
  const [minutes, setMinutes] = useState('')
  const [pages, setPages] = useState('')
  const stats = sessionStats(sessions)
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date))

  const add = () => {
    const m = Number(minutes)
    if (!date || !(m > 0)) return
    const p = Number(pages)
    onChange([...sessions, { id: crypto.randomUUID(), date, minutes: Math.round(m), pages: p > 0 ? Math.round(p) : undefined, source: 'manual' }])
    setMinutes(''); setPages('')
  }

  return (
    <div className="reading-sessions">
      {stats.minutes > 0 && (
        <p className="reading-sessions-stats">
          <span><strong>{formatMinutes(stats.minutes)}</strong> {t('in total')}</span>
          {stats.pagesPerDay != null && <span><strong>{stats.pagesPerDay}</strong> {t('pages a day')}</span>}
          {stats.pagesPerHour != null && <span><strong>{stats.pagesPerHour}</strong> {t('pages an hour')}</span>}
        </p>
      )}
      <div className="reading-sessions-add">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('Day')} />
        <input value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder={t('Minutes')} aria-label={t('Minutes')} />
        <input value={pages} onChange={(e) => setPages(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder={t('Pages (optional)')} aria-label={t('Pages (optional)')} />
        <button type="button" className="secondary-btn" disabled={!date || !(Number(minutes) > 0)} onClick={add}>{t('Log')}</button>
      </div>
      {sorted.length > 0 && (
        <ul className="reading-sessions-list">
          {sorted.map((s) => (
            <li key={s.id}>
              <span className="reading-sessions-day">{s.total ? t('Up to {date}', { date: formatDay(s.date) }) : formatDay(s.date)}</span>
              <span>{formatMinutes(s.minutes)}</span>
              <span className="hint">{s.pages ? t('{n} pages', { n: s.pages }) : ''}</span>
              <span className="hint">{s.source === 'kobo' ? 'Kobo' : s.source === 'koreader' ? 'KOReader' : ''}</span>
              <button type="button" className="icon-btn" aria-label={t('Remove')} title={t('Remove')} onClick={() => onChange(sessions.filter((x) => x.id !== s.id))}><TrashIcon size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
