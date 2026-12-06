// "Where to watch" on a movie's or show's page: the services that stream,
// rent or sell it in the chosen country, from TMDb (data by JustWatch).
// Needs the user's TMDb key; the country is remembered on this device.

import { useEffect, useState } from 'react'
import type { AnyItem } from '../../types'
import { isTauriHost } from '../../utils/ipc-shim'
import { invoke } from '../../utils/ipc'
import { parseWatchProviders, providersCache, regionName, setWatchRegion, watchRegion, type Provider, type WatchProviders } from '../../utils/watchProviders'
import { locale, t } from '../../i18n'

const openUrl = (url: string) => { void invoke('updates:open-url', url) }

export default function DetailWatchProviders({ item, kind, year, apiKey }: { item: AnyItem; kind: 'movie' | 'tv'; year?: string; apiKey: string }) {
  const key = item.tmdbId ? `${kind}:${item.tmdbId}` : `${kind}:${item.title.toLowerCase()}:${year ?? ''}`
  const [state, setState] = useState<{ key: string; result?: WatchProviders | null }>(() => ({ key, result: providersCache.get(key)?.value }))
  const [region, setRegion] = useState(watchRegion)
  const desktop = isTauriHost()

  useEffect(() => {
    const hit = providersCache.get(key)
    if (hit) { setState({ key, result: hit.value }); return }
    if (!desktop) return
    let live = true
    setState({ key })
    window.ipcRenderer.invoke('tmdb:watch-providers', apiKey, kind, item.tmdbId || null, item.title, year ?? null)
      .then((r: { ok: boolean; data?: unknown }) => {
        if (!r.ok) return
        const result = parseWatchProviders(r.data)
        providersCache.set(key, result)
        if (live) setState({ key, result })
      })
      .catch(() => { /* offline: the section stays hidden */ })
    return () => { live = false }
  }, [key, desktop, apiKey, kind, item.tmdbId, item.title, year])

  const result = state.key === key ? state.result : undefined
  if (!result) return null
  const codes = Object.keys(result.regions)
  if (codes.length === 0) return null
  const here = result.regions[region]
  const lang = locale()
  const options = (codes.includes(region) ? codes : [...codes, region])
    .map((c) => ({ code: c, name: regionName(c, lang) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang))

  const group = (label: string, list: Provider[]) => list.length > 0 && (
    <div className="watch-group">
      <span className="watch-group-label">{label}</span>
      <div className="watch-logos">
        {list.map((p) => (
          <a
            key={p.id}
            className="watch-logo"
            href={here?.link}
            title={p.name}
            onClick={(e) => { e.preventDefault(); if (here?.link) openUrl(here.link) }}
          >
            {p.logo ? <img src={p.logo} alt={p.name} loading="lazy" /> : <span>{p.name}</span>}
          </a>
        ))}
      </div>
    </div>
  )

  return (
    <div className="field-group watch-providers">
      <div className="watch-head">
        <label htmlFor={`watch-region-${item.id}`}>{t('Where to watch')}</label>
        <select id={`watch-region-${item.id}`} value={region} onChange={(e) => { setRegion(e.target.value); setWatchRegion(e.target.value) }}>
          {options.map((o) => <option key={o.code} value={o.code}>{o.name}</option>)}
        </select>
      </div>
      {here && (here.stream.length + here.free.length + here.rent.length + here.buy.length) > 0 ? (
        <>
          {group(t('Stream'), here.stream)}
          {group(t('Free'), here.free)}
          {group(t('Rent'), here.rent)}
          {group(t('Buy'), here.buy)}
        </>
      ) : (
        <p className="hint">{t('Not available to watch online in {country}.', { country: regionName(region, lang) })}</p>
      )}
      <p className="hint watch-credit">{t('Availability from TMDb and JustWatch.')}</p>
    </div>
  )
}
