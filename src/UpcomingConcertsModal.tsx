// Upcoming concerts of the artists in your Music library, from
// Ticketmaster, optionally in one country. Looked up when asked, one
// artist at a time, so the free key's limits are never reached.

import { useState } from 'react'
import type { AnyItem, MusicArtist } from './types'
import { plural, t } from './i18n'
import { formatDay } from './utils/format'
import { isTauriHost } from './utils/ipc-shim'
import { invoke } from './utils/ipc'
import { byDate, libraryArtists, readConcerts, type Concert } from './utils/concerts'

interface Props {
  items: AnyItem[]
  artists: MusicArtist[]
  apiKey?: string
  country?: string
  onCountry: (country: string) => void
  onClose: () => void
}

/** Discovery allows 5 requests a second and 5000 a day. */
const MAX_ARTISTS = 150
const GAP_MS = 250

const openUrl = (url: string) => { void invoke('updates:open-url', url) }

export default function UpcomingConcertsModal({ items, artists, apiKey, country = '', onCountry, onClose }: Props) {
  const [code, setCode] = useState(country)
  const [shows, setShows] = useState<Concert[] | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const names = libraryArtists(artists, items).slice(0, MAX_ARTISTS)
  const ready = isTauriHost() && !!apiKey?.trim()

  const lookUp = async () => {
    const cc = code.trim().toUpperCase()
    onCountry(cc)
    setShows(null); setError('')
    const found: Concert[] = []
    for (let i = 0; i < names.length; i++) {
      setProgress({ done: i, total: names.length })
      try {
        const raw = await window.ipcRenderer.invoke('concerts:upcoming', apiKey, names[i], cc || null)
        found.push(...readConcerts(raw, names[i]))
      } catch (e) {
        setError(String(e instanceof Error ? e.message : e))
        break
      }
      await new Promise((r) => setTimeout(r, GAP_MS))
    }
    setProgress(null)
    setShows(byDate(found))
  }

  const months = new Map<string, Concert[]>()
  for (const s of shows ?? []) months.set(s.date.slice(0, 7), [...(months.get(s.date.slice(0, 7)) ?? []), s])
  const monthName = (ym: string) => new Date(`${ym}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 760, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Upcoming concerts')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {!isTauriHost() ? (
            <p className="hint">{t('Upcoming concerts work in the desktop app.')}</p>
          ) : !apiKey?.trim() ? (
            <p className="hint">{t('Add a free Ticketmaster key in Settings → Integrations to see upcoming concerts of your artists.')}</p>
          ) : names.length === 0 ? (
            <p className="hint">{t('Add albums or artists to your Music library first.')}</p>
          ) : (
            <>
              <form className="pull-week" onSubmit={(e) => { e.preventDefault(); void lookUp() }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span>{t('Country')}</span>
                  <input value={code} onChange={(e) => setCode(e.target.value.replace(/[^a-z]/gi, '').slice(0, 2))} placeholder={t('All')} aria-label={t('Country code, e.g. AR')} style={{ width: 60 }} />
                </label>
                <button type="submit" className="primary-btn" disabled={!ready || !!progress}>
                  {progress ? t('Checking {done} of {total}…', progress) : t('Look up')}
                </button>
                <span className="hint" style={{ margin: 0 }}>{plural(names.length, '{n} artist from your library', '{n} artists from your library')}</span>
              </form>
              <p className="hint">{t('Two-letter country code (AR, ES, MX, US…), or empty for every country.')}</p>
              {error && <p className="save-files-error">{error}</p>}
              {shows && (shows.length === 0 ? (
                <p className="hint">{t('No upcoming concerts found for your artists.')}</p>
              ) : (
                [...months.entries()].map(([ym, list]) => (
                  <section key={ym} className="physical-shelf">
                    <h3 style={{ textTransform: 'capitalize' }}>{monthName(ym)}</h3>
                    <ul className="concert-list">
                      {list.map((c) => (
                        <li key={c.id}>
                          <span className="concert-date">{formatDay(c.date)}{c.time && <span className="hint">{' '}{c.time}</span>}</span>
                          <span className="concert-what">
                            <strong>{c.artist}</strong>
                            <span className="hint">{[c.venue, c.city, c.country].filter(Boolean).join(' · ')}</span>
                          </span>
                          {c.url && <a href={c.url} onClick={(e) => { e.preventDefault(); openUrl(c.url!) }}>{t('Tickets')}</a>}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
