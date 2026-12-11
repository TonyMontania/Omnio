// Plays of a board game: the day, who played, who won and how long.

import { useState } from 'react'
import type { BoardGamePlay } from '../types/collectibles'
import { t } from '../i18n'
import { formatDay } from '../utils/format'
import { formatMinutes } from '../utils/ereader'
import { TrashIcon } from '../icons'
import { localToday, parsePlayers, playStats } from './plays'

interface Props {
  plays: BoardGamePlay[]
  onChange: (next: BoardGamePlay[]) => void
}

export default function BoardGamePlaysEditor({ plays, onChange }: Props) {
  const [date, setDate] = useState(localToday)
  const [players, setPlayers] = useState('')
  const [winner, setWinner] = useState('')
  const [minutes, setMinutes] = useState('')
  const stats = playStats(plays)
  const sorted = [...plays].sort((a, b) => b.date.localeCompare(a.date))

  const add = () => {
    if (!date) return
    const m = Number(minutes)
    const list = parsePlayers(players)
    onChange([...plays, {
      id: crypto.randomUUID(),
      date,
      players: list.length > 0 ? list : undefined,
      winner: winner.trim() || undefined,
      minutes: m > 0 ? Math.round(m) : undefined,
    }])
    setWinner(''); setMinutes('')
  }

  return (
    <div className="bg-plays">
      {stats.count > 0 && (
        <p className="reading-sessions-stats">
          <span><strong>{stats.count}</strong> {stats.count === 1 ? t('play') : t('plays')}</span>
          {stats.minutes > 0 && <span><strong>{formatMinutes(stats.minutes)}</strong> {t('in total')}</span>}
          {stats.winners[0] && <span>{t('Most wins: {name} ({n})', { name: stats.winners[0].name, n: stats.winners[0].wins })}</span>}
        </p>
      )}
      <div className="bg-plays-add">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label={t('Day')} />
        <input value={players} onChange={(e) => setPlayers(e.target.value)} placeholder={t('Players, separated by commas')} aria-label={t('Players')} />
        <input value={winner} onChange={(e) => setWinner(e.target.value)} placeholder={t('Winner (optional)')} aria-label={t('Winner')} />
        <input value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder={t('Minutes')} aria-label={t('Minutes')} />
        <button type="button" className="secondary-btn" disabled={!date} onClick={add}>{t('Log play')}</button>
      </div>
      {sorted.length > 0 && (
        <ul className="bg-plays-list">
          {sorted.map((p) => (
            <li key={p.id}>
              <span>{formatDay(p.date)}</span>
              <span className="hint">{p.players?.join(', ') ?? ''}</span>
              <span>{p.winner ? t('Won: {name}', { name: p.winner }) : ''}</span>
              <span className="hint">{p.minutes ? formatMinutes(p.minutes) : ''}</span>
              <button type="button" className="icon-btn" aria-label={t('Remove')} title={t('Remove')} onClick={() => onChange(plays.filter((x) => x.id !== p.id))}><TrashIcon size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
