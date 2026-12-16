// Fetch metadata → LRCLIB: the album's tracklist with the lyrics each
// track has, fetched one by one or all the missing ones at once. Each
// result goes straight into that track.

import { useState } from 'react'
import type { Track } from '../../types/entities'
import { t } from '../../i18n'
import { CheckIcon } from '../../icons'
import FetchWindow from './FetchWindow'

interface Props {
  tracks: Track[]
  mainArtist: string
  albumTitle: string
  onLyrics: (trackId: string, lyrics: string) => void
  onClose: () => void
}

type Row = 'fetching' | 'missing'

export default function LyricsFetcher({ tracks, mainArtist, albumTitle, onLyrics, onClose }: Props) {
  const [state, setState] = useState<Record<string, Row>>({})
  const [running, setRunning] = useState(false)

  const fetchOne = async (track: Track) => {
    setState((s) => ({ ...s, [track.id]: 'fetching' }))
    const res = await window.ipcRenderer.invoke('lrclib:track', track.name, (track.artist || mainArtist).trim(), albumTitle) as
      | { ok: true; data: { lyrics: string; synced: boolean } }
      | { ok: false; error: string }
    if (res.ok && res.data.lyrics) {
      onLyrics(track.id, res.data.lyrics)
      setState((s) => { const n = { ...s }; delete n[track.id]; return n })
    } else {
      setState((s) => ({ ...s, [track.id]: 'missing' }))
    }
  }

  const missing = tracks.filter((tr) => !tr.lyrics?.trim() && tr.name.trim())
  const fetchMissing = async () => {
    setRunning(true)
    for (const tr of missing) await fetchOne(tr)
    setRunning(false)
  }

  return (
    <FetchWindow
      title={t('Lyrics · LRCLIB')}
      onClose={onClose}
      footer={tracks.length > 0 && (
        <button type="button" className="secondary-btn" disabled={running || missing.length === 0} onClick={() => void fetchMissing()}>
          {running ? t('Fetching…') : t('Fetch missing lyrics')}
        </button>
      )}
    >
      {tracks.length === 0 ? (
        <p className="hint">{t('Add the tracklist first, by hand or from MusicBrainz or iTunes.')}</p>
      ) : (
        <ul className="fetch-pick-list">
          {tracks.map((tr) => {
            const has = !!tr.lyrics?.trim()
            const row = state[tr.id]
            return (
              <li key={tr.id}>
                <div className={`fetch-pick-row${has ? ' is-done' : ''}`}>
                  <span className="fetch-pick-num">{tr.number}</span>
                  <span className="fetch-pick-main">{tr.name || '—'}</span>
                  <span className="fetch-pick-meta">
                    {has ? <><CheckIcon size={12} /> {t('Has lyrics')}</>
                      : row === 'fetching' ? t('Fetching…')
                      : row === 'missing' ? t('Not found on LRCLIB')
                      : null}
                  </span>
                  {!has && (
                    <button type="button" className="secondary-btn" disabled={running || row === 'fetching' || !tr.name.trim()} onClick={() => void fetchOne(tr)}>
                      {t('Fetch')}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </FetchWindow>
  )
}
