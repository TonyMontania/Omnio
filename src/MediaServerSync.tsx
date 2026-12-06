// Brings watched movies and shows over from the user's own Plex,
// Jellyfin or Kodi. The server is only read; each row says what it would
// change in the library, and nothing is applied until the user confirms.

import { useMemo, useState } from 'react'
import type { Item } from './types'
import { plural, t } from './i18n'
import { Choice, SecretInput } from './settings/SettingsLayout'
import { isTauriHost } from './utils/ipc-shim'
import {
  findMatch, itemFor, jellyfinUsers, parseMediaServer, patchFor,
  type MediaServerConnection, type MediaServerKind, type WatchedRow,
} from './utils/mediaServer'

interface Props {
  existingItems: Item[]
  connection?: MediaServerConnection
  onSaveConnection: (connection: MediaServerConnection) => void
  onImport: (result: { updates: Map<string, Partial<Item>>; creates: Item[] }) => void
  onClose: () => void
}

type Action = 'apply' | 'create' | 'skip'

const SERVERS: { value: MediaServerKind; label: string }[] = [
  { value: 'plex', label: 'Plex' },
  { value: 'jellyfin', label: 'Jellyfin / Emby' },
  { value: 'kodi', label: 'Kodi' },
]

const PORTS: Record<MediaServerKind, string> = { plex: '32400', jellyfin: '8096', kodi: '8080' }

function hintFor(kind: MediaServerKind): string {
  if (kind === 'plex') return t('The token is in Plex Web: open any title, choose Get Info → View XML, and copy the value after X-Plex-Token= in the address.')
  if (kind === 'jellyfin') return t('Create an API key under Dashboard → API Keys. Write your username if the server has more than one.')
  return t('In Kodi, turn on Settings → Services → Control → Allow remote control via HTTP, and use the username and password set there.')
}

export default function MediaServerSync({ existingItems, connection, onSaveConnection, onImport, onClose }: Props) {
  const [kind, setKind] = useState<MediaServerKind>(connection?.kind ?? 'plex')
  const [url, setUrl] = useState(connection?.url ?? '')
  const [token, setToken] = useState(connection?.token ?? '')
  const [user, setUser] = useState(connection?.user ?? '')
  const [password, setPassword] = useState(connection?.password ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [rows, setRows] = useState<WatchedRow[] | null>(null)
  const [actions, setActions] = useState<Record<string, Action>>({})

  const desktop = isTauriHost()
  const needsToken = kind !== 'kodi'
  const ready = !!url.trim() && (!needsToken || !!token.trim())

  // Matches and what each row would change, worked out once per answer.
  const plan = useMemo(() => {
    if (!rows) return null
    const list = rows.map((r) => {
      const match = findMatch(existingItems, r)
      return { row: r, match, patch: match ? patchFor(match, r) : null }
    })
    return { pending: list.filter((p) => !p.match || p.patch), upToDate: list.filter((p) => p.match && !p.patch).length }
  }, [rows, existingItems])

  const read = async () => {
    if (!ready) return
    setLoading(true); setError(''); setRows(null)
    const conn: MediaServerConnection = {
      kind, url: url.trim(),
      ...(needsToken ? { token: token.trim() } : {}),
      ...(kind !== 'plex' && user.trim() ? { user: user.trim() } : {}),
      ...(kind === 'kodi' && password ? { password } : {}),
    }
    try {
      const raw = await window.ipcRenderer.invoke('mediaserver:library', conn.kind, conn.url, conn.token ?? null, conn.user ?? null, conn.password ?? null)
      const parsed = parseMediaServer(kind, raw)
      onSaveConnection(conn)
      const next: Record<string, Action> = {}
      for (const r of parsed) next[r.key] = findMatch(existingItems, r) ? 'apply' : 'create'
      setActions(next)
      setRows(parsed)
    } catch (e) {
      const message = String(e instanceof Error ? e.message : e)
      const users = jellyfinUsers(message)
      setError(users
        ? t('This server has more than one user ({names}). Write yours in Username.', { names: users.join(', ') })
        : t('Couldn\'t read the server: {error}', { error: message }))
    } finally {
      setLoading(false)
    }
  }

  const counts = useMemo(() => {
    let apply = 0, create = 0
    for (const p of plan?.pending ?? []) {
      const a = actions[p.row.key]
      if (a === 'apply' && p.match) apply++
      else if (a === 'create') create++
    }
    return { apply, create }
  }, [plan, actions])

  const confirm = () => {
    if (!plan) return
    const updates = new Map<string, Partial<Item>>()
    const creates: Item[] = []
    const now = Date.now()
    for (const { row, match, patch } of plan.pending) {
      const a = actions[row.key]
      if (a === 'apply' && match && patch) updates.set(match.id, patch)
      else if (a === 'create') creates.push(itemFor(row, now))
    }
    onImport({ updates, creates })
    onClose()
  }

  const total = counts.apply + counts.create

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900, width: '95vw', maxHeight: '85vh' }}>
        <div className="modal-header">
          <h2>{t('Sync from Plex, Jellyfin or Kodi')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>
            {t('Reads which movies and series you watched on your media server and brings that over to Movies and Series. Nothing changes on the server, and you choose what to apply.')}
          </p>
          {!desktop ? (
            <p className="hint">{t('Syncing with a media server works in the desktop app.')}</p>
          ) : (
            <form className="media-server-form" onSubmit={(e) => { e.preventDefault(); void read() }}>
              <Choice value={kind} options={SERVERS} onChange={(k) => { setKind(k); setRows(null); setError('') }} />
              <label>
                <span>{t('Address')}</span>
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`http://192.168.1.10:${PORTS[kind]}`} spellCheck={false} />
              </label>
              {needsToken && (
                <label>
                  <span>{kind === 'plex' ? t('Plex token') : t('API key')}</span>
                  <SecretInput value={token} onChange={setToken} label={kind === 'plex' ? t('Plex token') : t('API key')} />
                </label>
              )}
              {kind !== 'plex' && (
                <label>
                  <span>{kind === 'jellyfin' ? t('Username (optional)') : t('Username')}</span>
                  <input value={user} onChange={(e) => setUser(e.target.value)} spellCheck={false} autoComplete="off" />
                </label>
              )}
              {kind === 'kodi' && (
                <label>
                  <span>{t('Password')}</span>
                  <SecretInput value={password} onChange={setPassword} label={t('Password')} />
                </label>
              )}
              <p className="hint">{hintFor(kind)}</p>
              <div>
                <button type="submit" className="secondary-btn" disabled={loading || !ready}>{loading ? t('Reading…') : t('Read watched')}</button>
              </div>
            </form>
          )}

          {error && <p className="save-files-error">{error}</p>}

          {plan && (
            <>
              <div className="importer-summary">
                <span>{plural(rows?.length ?? 0, '{n} watched title', '{n} watched titles')}</span>
                <span className="importer-new">{t('{create} to create', { create: counts.create })}</span>
                <span className="importer-dupe">{t('{apply} to apply', { apply: counts.apply })}</span>
                {plan.upToDate > 0 && <span className="importer-dupe">{t('{n} already up to date', { n: plan.upToDate })}</span>}
              </div>
              {plan.pending.length === 0 ? (
                <p className="hint">{t('Your library already has everything the server shows as watched.')}</p>
              ) : (
                <div className="importer-table-wrap">
                  <table className="importer-table">
                    <thead>
                      <tr>
                        <th>{t('Title')}</th>
                        <th style={{ width: 60 }}>{t('Year')}</th>
                        <th style={{ width: 110 }}>{t('Watched')}</th>
                        <th style={{ width: 110 }}>{t('Last watched')}</th>
                        <th style={{ width: 180 }}>{t('Action')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {plan.pending.map(({ row, match }) => (
                        <tr key={row.key} className={match ? '' : 'dupe'}>
                          <td>{row.title}</td>
                          <td>{row.year ?? '—'}</td>
                          <td>
                            {row.kind === 'movie'
                              ? plural(row.watched, '{n} time', '{n} times')
                              : row.totalEpisodes
                                ? t('{n} of {total} ep.', { n: row.watched, total: row.totalEpisodes })
                                : plural(row.watched, '{n} episode', '{n} episodes')}
                          </td>
                          <td>{row.lastWatchedAt ?? '—'}</td>
                          <td>
                            <select value={actions[row.key] ?? 'skip'} onChange={(e) => setActions((s) => ({ ...s, [row.key]: e.target.value as Action }))}>
                              {match && <option value="apply">{t('Apply to existing')}</option>}
                              <option value="create">{row.kind === 'movie' ? t('Create in Movies') : t('Create in Series')}</option>
                              <option value="skip">{t('Skip')}</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
        {plan && plan.pending.length > 0 && (
          <div className="modal-footer">
            <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
            <button type="button" className="primary-btn" disabled={total === 0} onClick={confirm}>
              {plural(total, 'Apply to {n} item', 'Apply to {n} items')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
