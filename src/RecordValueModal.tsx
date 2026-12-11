// What your records are worth on Discogs. Albums are linked to the
// releases in your Discogs collection by artist and title, then each one
// is priced at the lowest copy for sale. Discogs' own estimate for the
// whole collection is shown alongside.

import { useMemo, useState } from 'react'
import type { AnyItem } from './types'
import { plural, t } from './i18n'
import { formatDay } from './utils/format'
import { isTauriHost } from './utils/ipc-shim'
import { assetSrc } from './types'
import { matchReleases, money, readEstimate, readStats, totals, type CollectionEstimate } from './utils/discogsValue'

interface Props {
  items: AnyItem[]
  user?: string
  token?: string
  onPatch: (patches: Map<string, Partial<AnyItem>>) => void
  onOpenItem: (item: AnyItem) => void
  onClose: () => void
}

/** Discogs allows 60 requests a minute with a token. */
const GAP_MS = 1100

export default function RecordValueModal({ items, user, token, onPatch, onOpenItem, onClose }: Props) {
  const [estimate, setEstimate] = useState<CollectionEstimate | null>(null)
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [error, setError] = useState('')
  const ready = isTauriHost() && !!user?.trim() && !!token?.trim()

  const albums = useMemo(() => items.filter((i) => i.categoryId === 'musica'), [items])
  const priced = useMemo(() => albums.filter((i) => i.discogsPrice).sort((a, b) => (b.discogsPrice?.value ?? -1) - (a.discogsPrice?.value ?? -1)), [albums])
  const linked = albums.filter((i) => i.discogsId).length
  const sums = totals(priced)

  const check = async () => {
    setError('')
    const today = new Date().toISOString().slice(0, 10)
    try {
      setEstimate(readEstimate(await window.ipcRenderer.invoke('discogs:collection-value', user, token)))
      const res = await window.ipcRenderer.invoke('discogs:collection', user, token) as { ok: boolean; data?: { releases?: unknown[] }; error?: string }
      if (!res?.ok) throw new Error(res?.error ?? t('Fetch failed'))
      const links = matchReleases(albums, res.data?.releases ?? [])
      const ids = new Map<string, number>(albums.filter((a) => a.discogsId).map((a) => [a.id, a.discogsId!]))
      links.forEach((id, itemId) => ids.set(itemId, id))
      const patches = new Map<string, Partial<AnyItem>>()
      links.forEach((discogsId, itemId) => patches.set(itemId, { discogsId }))
      const todo = [...ids.entries()]
      for (let i = 0; i < todo.length; i++) {
        setProgress({ done: i, total: todo.length })
        const [itemId, id] = todo[i]
        const raw = await window.ipcRenderer.invoke('discogs:release-stats', id, token, null)
        patches.set(itemId, { ...patches.get(itemId), discogsPrice: readStats(raw, today) })
        if (i % 10 === 9) onPatch(new Map(patches))
        await new Promise((r) => setTimeout(r, GAP_MS))
      }
      onPatch(patches)
    } catch (e) {
      setError(String(e instanceof Error ? e.message : e))
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 760, width: '94vw', maxHeight: '86vh' }}>
        <div className="modal-header">
          <h2>{t('Record value')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {!isTauriHost() ? (
            <p className="hint">{t('Record prices work in the desktop app.')}</p>
          ) : !user?.trim() || !token?.trim() ? (
            <p className="hint">{t('Add your Discogs username and token in Settings → Integrations to see what your records are worth.')}</p>
          ) : (
            <>
              <div className="pull-week">
                <button type="button" className="primary-btn" disabled={!ready || !!progress} onClick={() => void check()}>
                  {progress ? t('Checking {done} of {total}…', progress) : t('Check prices')}
                </button>
                <span className="hint" style={{ margin: 0 }}>{t('Links your albums to your Discogs collection by artist and title, then looks up the lowest price of each.')}</span>
              </div>
              {error && <p className="save-files-error">{error}</p>}
              {estimate && (estimate.median || estimate.minimum) && (
                <p className="record-estimate">
                  {t('Discogs estimate for your collection')}: <strong>{estimate.median}</strong>
                  <span className="hint">{' '}{t('(from {minimum} to {maximum})', { minimum: estimate.minimum ?? '?', maximum: estimate.maximum ?? '?' })}</span>
                </p>
              )}
              {priced.length > 0 && (
                <>
                  <div className="importer-summary">
                    <span>{plural(linked, '{n} album linked to Discogs', '{n} albums linked to Discogs')}</span>
                    {sums.map((s) => <span key={s.currency} className="importer-new">{t('Lowest prices add up to {total}', { total: money(s.value, s.currency) })}</span>)}
                  </div>
                  <ul className="record-list">
                    {priced.map((it) => (
                      <li key={it.id}>
                        {it.cover ? <img src={assetSrc(it.cover)} alt="" /> : <span className="record-cover" />}
                        <button type="button" className="link-btn record-what" onClick={() => onOpenItem(it)}>
                          <strong>{it.title}</strong>
                          <span className="hint">{it.artist}</span>
                        </button>
                        <span className="record-price">
                          {it.discogsPrice?.value != null && it.discogsPrice.currency
                            ? money(it.discogsPrice.value, it.discogsPrice.currency)
                            : <span className="hint">{t('Not for sale')}</span>}
                          <span className="hint">{plural(it.discogsPrice?.forSale ?? 0, '{n} copy for sale', '{n} copies for sale')}{' · '}{formatDay(it.discogsPrice!.checkedAt)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {!progress && priced.length === 0 && <p className="hint">{plural(linked, '{n} album linked to Discogs', '{n} albums linked to Discogs')}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
