// Last.fm and ListenBrainz sync.
//
// ListenBrainz needs only a username: its statistics are public.
//
// Alternative to the CSV-based LastfmImporter: no export tool needed,
// just an API key + username in Settings. Calls `user.getTopAlbums`
// and matches results against the Music library by artist + title.
// Accepting a match marks the album as consumed and appends a note
// entry to its History log with the playcount and today's date.
//
// Never overwrites an existing "Last.fm" note on the same album —
// re-runs skip already-synced items so playcounts don't compound.

import { useMemo, useState } from 'react'
import type { Item, RewatchEntry } from './types'
import { assetSrc } from './types'
import { plural, t } from './i18n'
import { fromListenBrainz, type LbRelease } from './utils/listenBrainz'

export type ListenSource = 'lastfm' | 'listenbrainz'

interface Props {
  existingItems: Item[]
  apiKey: string
  username: string
  source?: ListenSource
  listenBrainzUser?: string
  onListenBrainzUser?: (user: string) => void
  onPatch: (patches: { id: string; consumed: true; rewatches: RewatchEntry[] }[]) => void
  onClose: () => void
}

type Period = 'overall' | '7day' | '1month' | '3month' | '6month' | '12month'

interface RawTopAlbum {
  name: string
  playcount: string
  artist?: { name?: string }
  image?: { size?: string; '#text'?: string }[]
  url?: string
}

interface Row {
  key: string
  rank: number
  artist: string
  album: string
  playcount: number
  imageUrl?: string
  matchedId?: string
}

function normalize(s: string): string {
  return s.toLowerCase()
    // Strip common bracket suffixes ("[Deluxe]", "(Remastered 2022)")
    // so a scrobbled Deluxe Edition matches the plain library entry.
    .replace(/[[(][^)\]]{1,30}[\])]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function findMatch(existing: Item[], artist: string, album: string): Item | undefined {
  const artistN = normalize(artist)
  const albumN = normalize(album)
  const musicItems = existing.filter((i) => i.categoryId === 'musica')
  const exact = musicItems.find((m) => normalize(m.artist ?? '') === artistN && normalize(m.title) === albumN)
  if (exact) return exact
  const artistMatches = musicItems.filter((m) => normalize(m.artist ?? '') === artistN)
  return artistMatches.find((m) => {
    const t = normalize(m.title)
    return t.includes(albumN) || albumN.includes(t)
  })
}

function pickImage(images?: { size?: string; '#text'?: string }[]): string | undefined {
  if (!images) return undefined
  const preferred = images.find((i) => i.size === 'large' || i.size === 'medium')
  const chosen = preferred ?? images[images.length - 1]
  const url = chosen?.['#text']?.trim()
  return url && url.length > 10 ? url : undefined
}

/** ListenBrainz's names for the same periods. */
const LB_RANGE: Record<Period, string> = {
  overall: 'all_time', '7day': 'week', '1month': 'month', '3month': 'quarter', '6month': 'half_yearly', '12month': 'year',
}

const PERIOD_LABELS: Record<Period, string> = {
  overall: t('Overall (all time)'),
  '7day': t('Last 7 days'),
  '1month': t('Last month'),
  '3month': t('Last 3 months'),
  '6month': t('Last 6 months'),
  '12month': t('Last 12 months'),
}

export default function LastfmApiSync({ existingItems, apiKey, username, source: initialSource = 'lastfm', listenBrainzUser = '', onListenBrainzUser, onPatch, onClose }: Props) {
  const [source, setSource] = useState<ListenSource>(initialSource)
  const [lbUser, setLbUser] = useState(listenBrainzUser)
  const serviceName = source === 'lastfm' ? 'Last.fm' : 'ListenBrainz'
  const [period, setPeriod] = useState<Period>('overall')
  const [limit, setLimit] = useState<number>(100)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())

  const musicById = useMemo(() => {
    const m = new Map<string, Item>()
    for (const it of existingItems) if (it.categoryId === 'musica') m.set(it.id, it)
    return m
  }, [existingItems])

  const fetchAndMatch = async () => {
    if (source === 'lastfm' && (!apiKey.trim() || !username.trim())) {
      setError(t('Set your Last.fm API key and username in Settings first.'))
      return
    }
    if (source === 'listenbrainz' && !lbUser.trim()) {
      setError(t('Write your ListenBrainz username.'))
      return
    }
    setLoading(true); setError(null); setRows([])
    try {
      let raw: RawTopAlbum[]
      if (source === 'listenbrainz') {
        raw = fromListenBrainz(await window.ipcRenderer.invoke('listenbrainz:top-releases', lbUser.trim(), LB_RANGE[period], limit) as LbRelease[])
        onListenBrainzUser?.(lbUser.trim())
        if (raw.length === 0) { setError(t('ListenBrainz has no statistics for this period yet. They are worked out once a day.')); return }
      } else {
        const res = await window.ipcRenderer.invoke('lastfm:top_albums', apiKey.trim(), username.trim(), limit, period) as
          | { ok: true; data: { topalbums?: { album?: RawTopAlbum[] } } }
          | { ok: false; error: string }
        if (!res?.ok) { setError(res?.error ?? t('Fetch failed')); return }
        raw = res.data.topalbums?.album ?? []
      }
      const parsed: Row[] = raw.map((a, i) => {
        const artistName = a.artist?.name ?? ''
        const albumName = a.name
        const match = findMatch(existingItems, artistName, albumName)
        return {
          key: crypto.randomUUID(),
          rank: i + 1,
          artist: artistName,
          album: albumName,
          playcount: parseInt(a.playcount ?? '0', 10) || 0,
          imageUrl: pickImage(a.image),
          matchedId: match?.id,
        }
      }).filter((r) => r.artist && r.album)
      setRows(parsed)
      setSelected(new Set(parsed.filter((r) => r.matchedId).map((r) => r.key)))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const toggle = (k: string) => setSelected((s) => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n })
  const setMatch = (key: string, id: string) => setRows((rs) => rs.map((r) => r.key === key ? { ...r, matchedId: id || undefined } : r))
  const matchedCount = useMemo(() => rows.filter((r) => r.matchedId).length, [rows])

  const handleImport = () => {
    const today = new Date().toISOString().slice(0, 10)
    const patches: { id: string; consumed: true; rewatches: RewatchEntry[] }[] = []
    const seen = new Set<string>()
    for (const r of rows) {
      if (!selected.has(r.key) || !r.matchedId) continue
      if (seen.has(r.matchedId)) continue
      seen.add(r.matchedId)
      const existing = musicById.get(r.matchedId)
      if (!existing) continue
      const existingLog = existing.rewatches ?? []
      const alreadyLogged = existingLog.some((e) => (e.notes ?? '').includes(serviceName))
      if (alreadyLogged) continue
      const entry: RewatchEntry = {
        id: crypto.randomUUID(),
        date: today,
        kind: 'note',
        notes: source === 'lastfm'
          ? t('{playcount} plays on Last.fm ({PERIOD_LABELS})', { playcount: r.playcount, PERIOD_LABELS: PERIOD_LABELS[period] })
          : t('{playcount} plays on ListenBrainz ({period})', { playcount: r.playcount, period: PERIOD_LABELS[period] }),
      }
      patches.push({
        id: r.matchedId,
        consumed: true,
        rewatches: [...existingLog, entry],
      })
    }
    if (patches.length > 0) onPatch(patches)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Sync plays from Last.fm or ListenBrainz')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>
            {t('Pulls your most played albums for the selected period and matches them against your Music library by artist + title. Accepting a match marks the album as listened and adds a note to its history with the play count and today\'s date. Nothing changes on the service.')}
          </p>

          <div className="importer-summary" style={{ marginTop: 4 }}>
            <div className="reading-order-modes" role="group" aria-label={t('Source')}>
              {(['lastfm', 'listenbrainz'] as ListenSource[]).map((s) => (
                <button key={s} type="button" className={source === s ? 'pill active' : 'pill'} aria-pressed={source === s} onClick={() => { setSource(s); setRows([]); setError(null) }}>
                  {s === 'lastfm' ? 'Last.fm' : 'ListenBrainz'}
                </button>
              ))}
            </div>
            {source === 'listenbrainz' && (
              <input value={lbUser} onChange={(e) => setLbUser(e.target.value)} placeholder={t('ListenBrainz username')} aria-label={t('ListenBrainz username')} spellCheck={false} style={{ width: 180 }} />
            )}
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>{t('Period')}</span>
              <select value={period} onChange={(e) => setPeriod(e.target.value as Period)}>
                {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
                  <option key={p} value={p}>{PERIOD_LABELS[p]}</option>
                ))}
              </select>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>{t('Limit')}</span>
              <select value={limit} onChange={(e) => setLimit(parseInt(e.target.value, 10))}>
                {[25, 50, 100, 200, 500].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <button type="button" className="secondary-btn" onClick={fetchAndMatch} disabled={loading}>
              {loading ? t('Fetching…') : t('Fetch top albums')}
            </button>
          </div>

          {error && <p className="save-files-error">{error}</p>}

          {rows.length > 0 && (
            <>
              <div className="importer-summary">
                <span>{t('{rows} albums', { rows: rows.length })}</span>
                <span className="importer-new">{t('{matchedCount} matched', { matchedCount: matchedCount })}</span>
                <span className="importer-dupe">{t('{rows} unmatched', { rows: rows.length - matchedCount })}</span>
                <div className="importer-select-actions">
                  <button type="button" onClick={() => setSelected(new Set(rows.filter((r) => r.matchedId).map((r) => r.key)))}>{t('Select matched')}</button>
                  <button type="button" onClick={() => setSelected(new Set())}>{t('Select none')}</button>
                </div>
              </div>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32 }}></th>
                      <th style={{ width: 40 }}>#</th>
                      <th style={{ width: 44 }}></th>
                      <th>{t('Artist — Album')}</th>
                      <th style={{ width: 80 }}>{t('Plays')}</th>
                      <th>{t('Library match')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => {
                      const match = r.matchedId ? musicById.get(r.matchedId) : undefined
                      return (
                        <tr key={r.key} className={match ? '' : 'dupe'}>
                          <td><input type="checkbox" checked={selected.has(r.key)} disabled={!r.matchedId} onChange={() => toggle(r.key)} /></td>
                          <td>{r.rank}</td>
                          <td>
                            {r.imageUrl
                              ? <img src={r.imageUrl} alt="" style={{ width: 34, height: 34, borderRadius: 3, display: 'block', objectFit: 'cover' }} />
                              : <span style={{ width: 34, height: 34, background: 'var(--surface-2)', display: 'inline-block', borderRadius: 3 }} />}
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{r.album}</div>
                            <div style={{ fontSize: 11.5, color: 'var(--text-dim)' }}>{r.artist}</div>
                          </td>
                          <td><span style={{ color: 'var(--accent)', fontWeight: 600 }}>{r.playcount}</span></td>
                          <td>
                            <select value={r.matchedId ?? ''} onChange={(e) => setMatch(r.key, e.target.value)}>
                              <option value="">{t('— no match —')}</option>
                              {Array.from(musicById.values()).map((m) => (
                                <option key={m.id} value={m.id}>{m.artist ? t('{artist} — {title}', { artist: m.artist, title: m.title }) : m.title}</option>
                              ))}
                            </select>
                            {match?.cover && <img src={assetSrc(match.cover)} alt="" style={{ width: 20, height: 20, marginLeft: 6, borderRadius: 2, verticalAlign: 'middle', objectFit: 'cover' }} />}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        {rows.length > 0 && (
          <div className="modal-footer">
            <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
            <button type="button" className="primary-btn" disabled={selected.size === 0} onClick={handleImport}>
              {plural(selected.size, 'Patch {n} album', 'Patch {n} albums')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
