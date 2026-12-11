// Board games from BoardGameGeek (a user's collection and logged plays)
// or from a BG Stats export. Games already in the library get the plays
// they're missing; the rest can be added.

import { useMemo, useState } from 'react'
import type { AnyItem, Item } from '../types'
import { OWN_STATUS_OPTIONS } from '../types'
import { plural, t } from '../i18n'
import { assetBasename, downloadImageAsset } from '../utils/files'
import { getCollection, getPlays } from './bgg'
import { importPatch, matchGame, parseBgStats, type ImportedGame } from './boardGameImport'

export type BoardGameSource = 'bgg' | 'bgstats'

interface Props {
  existingItems: Item[]
  initial?: BoardGameSource
  bggToken?: string
  onApply: (updates: Map<string, Partial<AnyItem>>, creates: Item[]) => void
  onClose: () => void
}

type Action = 'update' | 'create' | 'skip'

const message = (e: unknown) => String(e instanceof Error ? e.message : e)

export default function BoardGameImportModal({ existingItems, initial = 'bgg', bggToken = '', onApply, onClose }: Props) {
  const [source, setSource] = useState<BoardGameSource>(initial)
  const [username, setUsername] = useState('')
  const [games, setGames] = useState<ImportedGame[]>([])
  const [actions, setActions] = useState<Record<string, Action>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const matches = useMemo(() => new Map(games.map((g) => [g.key, matchGame(existingItems, g)])), [games, existingItems])

  const setResult = (found: ImportedGame[]) => {
    setGames(found)
    const init: Record<string, Action> = {}
    for (const g of found) init[g.key] = matchGame(existingItems, g) ? 'update' : g.status === 'sold' ? 'skip' : 'create'
    setActions(init)
    if (found.length === 0) setError(t('No board games found.'))
  }

  const readBgg = async () => {
    setBusy(t('Reading the collection…')); setError(null)
    try {
      const owned = await getCollection(bggToken, username.trim())
      setBusy(t('Reading the plays…'))
      const plays = await getPlays(bggToken, username.trim())
      setResult(owned.map((g) => ({
        key: `bgg:${g.id}`,
        title: g.name,
        year: g.year,
        bggId: g.id,
        image: g.image,
        status: g.status,
        rating: g.rating ? Math.round(g.rating * 50) / 100 : undefined,
        note: g.comment,
        plays: plays.get(g.id) ?? [],
      })))
    } catch (e) {
      setError(message(e))
    } finally {
      setBusy(null)
    }
  }

  const readBgStats = async (file: File) => {
    setError(null)
    try {
      setResult(parseBgStats(await file.text()))
    } catch {
      setError(t('This file is not a BG Stats export (JSON).'))
    }
  }

  const counts = { update: 0, create: 0 }
  for (const g of games) {
    const a = actions[g.key]
    if (a === 'update' && matches.get(g.key)) counts.update++
    else if (a === 'create') counts.create++
  }

  const apply = async () => {
    setBusy(t('Adding…'))
    const updates = new Map<string, Partial<AnyItem>>()
    const creates: Item[] = []
    const now = Date.now()
    for (const g of games) {
      const a = actions[g.key]
      const match = matches.get(g.key)
      if (a === 'update' && match) {
        const patch = importPatch(match, g)
        if (patch.cover) delete patch.cover
        if (Object.keys(patch).length) updates.set(match.id, patch)
      } else if (a === 'create') {
        const patch = importPatch(undefined, g)
        if (patch.cover) {
          patch.cover = (await downloadImageAsset(patch.cover, 'board_games', 'cover', assetBasename(g.title, 'cover')) as string | null) || undefined
        }
        creates.push({ ...patch, id: crypto.randomUUID(), categoryId: 'board_games', title: g.title, createdAt: now } as Item)
      }
    }
    setBusy(null)
    onApply(updates, creates)
    onClose()
  }

  const statusLabel = (s: string) => OWN_STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Import board games')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <div className="reading-order-modes" role="group" aria-label={t('Source')}>
            {(['bgg', 'bgstats'] as BoardGameSource[]).map((k) => (
              <button key={k} type="button" className={source === k ? 'pill active' : 'pill'} aria-pressed={source === k} onClick={() => { setSource(k); setGames([]); setError(null) }}>
                {k === 'bgg' ? 'BoardGameGeek' : 'BG Stats'}
              </button>
            ))}
          </div>
          {source === 'bgg' ? (
            <>
              <p className="hint">{t('Brings the games you own, preordered, wish for or sold, with your ratings and every play you logged.')}</p>
              {!bggToken.trim() ? (
                <p className="hint">{t('Add your BoardGameGeek token in Settings → Integrations first.')}</p>
              ) : (
                <div className="importer-summary" style={{ marginTop: 4 }}>
                  <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={t('BoardGameGeek username')} style={{ flex: 1, minWidth: 240 }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && username.trim() && !busy) void readBgg() }} />
                  <button type="button" className="secondary-btn" disabled={!!busy || !username.trim()} onClick={() => void readBgg()}>{busy ?? t('Read collection')}</button>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="hint">{t('In BG Stats, export your data as a JSON file and pick it here. Brings your games, ratings and every play with players, winner and length.')}</p>
              <div className="importer-summary" style={{ marginTop: 4 }}>
                <input type="file" accept=".json,.bgsplay" id="bgstats-file" style={{ display: 'none' }} onChange={(e) => { if (e.target.files?.[0]) void readBgStats(e.target.files[0]); e.target.value = '' }} />
                <label htmlFor="bgstats-file" className="secondary-btn">{t('Pick the export…')}</label>
              </div>
            </>
          )}
          {error && <p className="save-files-error">{error}</p>}
          {games.length > 0 && (
            <>
              <div className="importer-summary">
                <span>{t('{rows} games found', { rows: games.length })}</span>
                <span className="importer-new">{t('{n} to update', { n: counts.update })}</span>
                <span className="importer-new">{t('{n} to add', { n: counts.create })}</span>
              </div>
              <div className="importer-table-wrap">
                <table className="importer-table">
                  <thead>
                    <tr>
                      <th>{t('Title')}</th>
                      <th style={{ width: 120 }}>{t('Status')}</th>
                      <th style={{ width: 70 }}>{t('Logged plays')}</th>
                      <th style={{ width: 190 }}>{t('In your library')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {games.map((g) => {
                      const match = matches.get(g.key)
                      return (
                        <tr key={g.key} className={actions[g.key] === 'skip' ? 'dupe' : ''}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{g.title}</div>
                            {g.year && <div className="hint" style={{ margin: 0, fontSize: 11 }}>{g.year}</div>}
                          </td>
                          <td>{statusLabel(g.status)}</td>
                          <td>{g.plays.length || '—'}</td>
                          <td>
                            <select value={actions[g.key]} onChange={(e) => setActions((s) => ({ ...s, [g.key]: e.target.value as Action }))} aria-label={t('What to do with {title}', { title: g.title })}>
                              {match && <option value="update">{t('Update “{title}”', { title: match.title })}</option>}
                              <option value="create">{t('Add as new')}</option>
                              <option value="skip">{t('Skip')}</option>
                            </select>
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
        {games.length > 0 && (
          <div className="modal-footer">
            <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
            <button type="button" className="primary-btn" disabled={!!busy || counts.update + counts.create === 0} onClick={() => void apply()}>
              {busy ?? plural(counts.update + counts.create, 'Import {n} game', 'Import {n} games')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
