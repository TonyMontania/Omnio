// Brings the series from the user's own Komga or Kavita server into the
// manga and comics libraries. The server is only read; what was found is
// shown before anything is added. The reading lives in utils/readingServer.

import { useMemo, useState } from 'react'
import type { AnyItem } from './types'
import { CATEGORIES } from './categories'
import { plural, t } from './i18n'
import { Choice, SecretInput } from './settings/SettingsLayout'
import { isTauriHost } from './utils/ipc-shim'
import { readReadingServer, type ReadingServerConnection, type ReadingServerKind } from './utils/readingServer'

interface Props {
  existingItems: AnyItem[]
  connection?: ReadingServerConnection
  onSaveConnection: (connection: ReadingServerConnection) => void
  onImport: (items: AnyItem[]) => void
  onClose: () => void
}

const SERVERS: { value: ReadingServerKind; label: string }[] = [
  { value: 'komga', label: 'Komga' },
  { value: 'kavita', label: 'Kavita' },
]
const PORTS: Record<ReadingServerKind, string> = { komga: '25600', kavita: '5000' }

const hintFor = (kind: ReadingServerKind) => kind === 'komga'
  ? t('Create an API key in Komga under Account settings → API keys.')
  : t('Your API key is in Kavita under User settings → Account (or 3rd Party Clients).')

export default function ReadingServerImporter({ existingItems, connection, onSaveConnection, onImport, onClose }: Props) {
  const [kind, setKind] = useState<ReadingServerKind>(connection?.kind ?? 'komga')
  const [url, setUrl] = useState(connection?.url ?? '')
  const [key, setKey] = useState(connection?.key ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [found, setFound] = useState<AnyItem[] | null>(null)
  const [skipExisting, setSkipExisting] = useState(true)

  const desktop = isTauriHost()
  const ready = !!url.trim() && !!key.trim()
  const existing = useMemo(() => new Set(existingItems.map((i) => `${i.categoryId}::${i.title.trim().toLowerCase()}`)), [existingItems])

  const read = async () => {
    if (!ready) return
    setLoading(true); setError(''); setFound(null)
    const conn: ReadingServerConnection = { kind, url: url.trim(), key: key.trim() }
    try {
      const raw = await window.ipcRenderer.invoke('readingserver:library', conn.kind, conn.url, conn.key)
      setFound(readReadingServer(kind, raw))
      onSaveConnection(conn)
    } catch (e) {
      setError(t('Couldn\'t read the server: {error}', { error: String(e instanceof Error ? e.message : e) }))
    } finally {
      setLoading(false)
    }
  }

  const toImport = useMemo(() => {
    if (!found) return []
    return skipExisting ? found.filter((i) => !existing.has(`${i.categoryId}::${i.title.trim().toLowerCase()}`)) : found
  }, [found, skipExisting, existing])

  const byLibrary = CATEGORIES
    .map((c) => ({ label: c.label, n: toImport.filter((i) => i.categoryId === c.id).length }))
    .filter((x) => x.n > 0)

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel fetch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Import from Komga or Kavita')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <p className="hint" style={{ marginTop: 0 }}>
            {t('Reads the series on your reading server and adds them to Manga, Manhwa, Manhua or Western Comics by the name of each server library, with how many books you read. Nothing changes on the server.')}
          </p>
          {!desktop ? (
            <p className="hint">{t('Reading from Komga or Kavita works in the desktop app.')}</p>
          ) : (
            <form className="media-server-form" onSubmit={(e) => { e.preventDefault(); void read() }}>
              <Choice value={kind} options={SERVERS} onChange={(k) => { setKind(k); setFound(null); setError('') }} />
              <label>
                <span>{t('Address')}</span>
                <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`http://192.168.1.10:${PORTS[kind]}`} spellCheck={false} />
              </label>
              <label>
                <span>{t('API key')}</span>
                <SecretInput value={key} onChange={setKey} label={t('API key')} />
              </label>
              <p className="hint">{hintFor(kind)}</p>
              <div>
                <button type="submit" className="secondary-btn" disabled={loading || !ready}>{loading ? t('Reading…') : t('Read series')}</button>
              </div>
            </form>
          )}
          {error && <p className="save-files-error">{error}</p>}
          {found && (
            <>
              <div className="mal-import-summary">
                <div><strong>{found.length}</strong>{' '}{t('series on the server')}</div>
                {byLibrary.map((x) => <div key={x.label}><span>{x.n}</span> {x.label}</div>)}
              </div>
              <label className="mal-skip">
                <input type="checkbox" checked={skipExisting} onChange={(e) => setSkipExisting(e.target.checked)} />
                {t('Skip titles that already exist in your library (case-insensitive match)')}
              </label>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" className="secondary-btn" onClick={onClose}>{t('Cancel')}</button>
                <button type="button" className="primary-btn" disabled={toImport.length === 0} onClick={() => { onImport(toImport); onClose() }}>
                  {plural(toImport.length, 'Import {n} title', 'Import {n} titles')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
