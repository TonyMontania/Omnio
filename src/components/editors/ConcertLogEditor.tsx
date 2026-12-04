// Log of concerts the user has attended for an album / artist entry.
// Shape mirrors RewatchListEditor: a small add-row on top, then a list of
// existing entries with per-row delete. Sorted newest-first for display.
// With a setlist.fm key, a show can be found by its date and brings its
// venue, city and the songs played.

import { useState } from 'react'
import type { ConcertEntry } from '../../types'
import { t } from '../../i18n'
import { foundShows, type FoundShow } from '../../utils/setlistfm'

type Props = {
  entries: ConcertEntry[]
  onChange: (next: ConcertEntry[]) => void
  /** Both needed to look shows up on setlist.fm. */
  artistName?: string
  setlistFmKey?: string
}

type Lookup = { target: string; busy: boolean; shows: FoundShow[]; error?: string }
const NEW = 'new'

export default function ConcertLogEditor({ entries, onChange, artistName, setlistFmKey }: Props) {
  const [date, setDate] = useState('')
  const [venue, setVenue] = useState('')
  const [city, setCity] = useState('')
  const [notes, setNotes] = useState('')
  const [setlist, setSetlist] = useState('')
  const [setlistUrl, setSetlistUrl] = useState<string | undefined>()
  const [lookup, setLookup] = useState<Lookup | null>(null)
  const canLookUp = !!(artistName?.trim() && setlistFmKey?.trim())

  const add = () => {
    if (!date && !venue.trim()) return
    onChange([
      { id: crypto.randomUUID(), date, venue: venue.trim(), city: city.trim() || undefined, notes: notes.trim() || undefined, setlist: setlist.trim() || undefined, setlistUrl },
      ...entries,
    ])
    setDate(''); setVenue(''); setCity(''); setNotes(''); setSetlist(''); setSetlistUrl(undefined); setLookup(null)
  }
  const remove = (id: string) => onChange(entries.filter((e) => e.id !== id))
  const sorted = [...entries].sort((a, b) => (b.date || '').localeCompare(a.date || ''))

  const find = async (target: string, day: string) => {
    setLookup({ target, busy: true, shows: [] })
    const r = await window.ipcRenderer.invoke('setlistfm:search', setlistFmKey!.trim(), artistName!.trim(), day)
    if (!r.ok) { setLookup({ target, busy: false, shows: [], error: r.error }); return }
    const shows = foundShows(r.data, t('Encore'))
    setLookup({ target, busy: false, shows, error: shows.length === 0 ? t('setlist.fm has no show of {artist} that day.', { artist: artistName!.trim() }) : undefined })
  }

  const apply = (show: FoundShow) => {
    if (lookup?.target === NEW) {
      setVenue(show.venue); setCity(show.city ?? ''); setSetlist(show.setlist ?? ''); setSetlistUrl(show.url)
    } else if (lookup) {
      onChange(entries.map((e) => e.id === lookup.target
        ? { ...e, venue: e.venue || show.venue, city: e.city || show.city, setlist: show.setlist ?? e.setlist, setlistUrl: show.url }
        : e))
    }
    setLookup(null)
  }

  const results = (target: string) => lookup?.target === target && (
    <div className="setlist-results">
      {lookup.busy && <p className="hint">{t('Looking on setlist.fm…')}</p>}
      {lookup.error && <p className="hint">{lookup.error}</p>}
      {lookup.shows.map((s) => (
        <button key={s.id} type="button" className="setlist-result" onClick={() => apply(s)}>
          <span className="setlist-result-venue">{[s.venue, s.city].filter(Boolean).join(' · ')}</span>
          <span className="setlist-result-meta">
            {[s.tour, s.songs > 0 ? (s.songs === 1 ? t('1 song') : t('{n} songs', { n: s.songs })) : t('No songs listed yet')].filter(Boolean).join(' · ')}
          </span>
        </button>
      ))}
    </div>
  )

  return (
    <div className="field-group">
      <label>{t('Concerts attended')}</label>
      <div className="concert-add-row">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <input placeholder={t('Venue')} value={venue} onChange={(e) => setVenue(e.target.value)} />
        <input placeholder={t('City (optional)')} value={city} onChange={(e) => setCity(e.target.value)} />
        <button type="button" onClick={add} disabled={!date && !venue.trim()}>{t('+ Add')}</button>
      </div>
      {canLookUp && (
        <button type="button" className="secondary-btn compact" style={{ alignSelf: 'flex-start' }} disabled={!date || lookup?.busy} onClick={() => void find(NEW, date)} title={date ? undefined : t('Pick the date first')}>
          {t('Find the show on setlist.fm')}
        </button>
      )}
      {results(NEW)}
      <textarea
        className="concert-notes-input"
        placeholder={t('Setlist (one line per song) or notes — optional, applies to the next Add')}
        value={setlist}
        onChange={(e) => setSetlist(e.target.value)}
        rows={setlist.includes('\n') ? 6 : 2}
      />
      <input
        placeholder={t('Extra notes — optional')}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      {sorted.length > 0 && (
        <ul className="concert-list">
          {sorted.map((c) => (
            <li key={c.id} className="concert-row">
              <div className="concert-head">
                <span className="concert-date">{c.date || '—'}</span>
                <span className="concert-venue">{c.venue}</span>
                {c.city && <span className="concert-city">{c.city}</span>}
                {canLookUp && c.date && !c.setlist && (
                  <button type="button" className="secondary-btn compact" disabled={lookup?.busy} onClick={() => void find(c.id, c.date)}>{t('Get the setlist')}</button>
                )}
                {c.setlistUrl && <a className="concert-source" href={c.setlistUrl} target="_blank" rel="noopener noreferrer">setlist.fm ↗</a>}
                <button type="button" className="concert-delete" onClick={() => remove(c.id)} title={t('Delete')}>✕</button>
              </div>
              {results(c.id)}
              {c.setlist && <pre className="concert-setlist">{c.setlist}</pre>}
              {c.notes && <p className="concert-notes">{c.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
