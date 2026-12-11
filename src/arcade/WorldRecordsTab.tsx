// World records next to your best, cell by cell, for Touhou games. The
// list comes from maribelhearn.com, loaded when the tab opens and kept
// for the session.

import { useEffect, useState } from 'react'
import type { ArcadeGame } from '../types/arcade'
import { cellKey } from '../types/arcade'
import { locale, t } from '../i18n'
import { LinkIcon } from '../icons'
import { bestByCell, parseRecords, recordFor, WORLD_RECORDS_URL, type WorldRecord } from './worldRecords'

let cache: WorldRecord[] | null = null

export default function WorldRecordsTab({ game }: { game: ArcadeGame }) {
  const [records, setRecords] = useState<WorldRecord[] | null>(cache)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setError(null)
    try {
      const raw = await window.ipcRenderer.invoke('touhou:world-records')
      cache = parseRecords(raw)
      setRecords(cache)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    }
  }
  useEffect(() => { if (!cache) void load() }, [])

  if (error) {
    return (
      <div>
        <p className="save-files-error">{error}</p>
        <button type="button" className="secondary-btn" onClick={() => void load()}>{t('Try again')}</button>
      </div>
    )
  }
  if (!records) return <p className="hint">{t('Loading world records…')}</p>

  const mine = bestByCell(game)
  const off = new Set(game.grid?.disabledCells ?? [])
  const fmt = (n: number) => n.toLocaleString(locale())
  const rows = (game.grid?.difficulties ?? []).flatMap((d) => (game.grid?.characters ?? []).flatMap((c) => {
    if (off.has(cellKey(c, d))) return []
    const wr = recordFor(records, game, c, d)
    return wr ? [{ c, d, wr, best: mine.get(cellKey(c, d)) }] : []
  }))

  return (
    <div className="world-records">
      <p className="hint">
        {t('Verified score records for each character and difficulty, next to your best.')}{' '}
        <a href={WORLD_RECORDS_URL} target="_blank" rel="noopener noreferrer">{t('Source: maribelhearn.com')}</a>
      </p>
      {rows.length === 0 ? (
        <p className="hint">{t('No world records match this grid. They are matched by the game\'s abbreviation and its character and difficulty names.')}</p>
      ) : (
        <table className="arcade-run-table">
          <thead>
            <tr>
              <th>{t('Difficulty')}</th>
              <th>{t('Character')}</th>
              <th>{t('Your best')}</th>
              <th>{t('World record')}</th>
              <th>{t('Of the record')}</th>
              <th>{t('Player')}</th>
              <th>{t('Date')}</th>
              <th>{t('Video')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ c, d, wr, best }) => (
              <tr key={cellKey(c, d)}>
                <td>{d}</td>
                <td>{c}</td>
                <td>{best != null ? fmt(best) : '—'}</td>
                <td>{fmt(wr.score)}</td>
                <td>{best != null && wr.score > 0 ? `${(Math.floor((best / wr.score) * 1000) / 10).toLocaleString(locale())}%` : '—'}</td>
                <td>{wr.player}</td>
                <td>{wr.date ?? '—'}</td>
                <td>{wr.video ? <a href={wr.video} target="_blank" rel="noopener noreferrer" aria-label={t('Watch the record')}><LinkIcon size={12} /></a> : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
