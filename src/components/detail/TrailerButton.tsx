// "Trailer" on a movie's or show's page: opens it on YouTube in the
// browser.

import { useState } from 'react'
import type { AnyItem } from '../../types'
import { getLanguage, t } from '../../i18n'
import { isTauriHost } from '../../utils/ipc-shim'
import { invoke } from '../../utils/ipc'
import { trailerSearchUrl, youtubeUrl } from '../../utils/trailer'
import { LinkIcon } from '../../icons'

const found = new Map<string, string | null>()

export default function TrailerButton({ item, kind, year, apiKey }: { item: AnyItem; kind: 'movie' | 'tv'; year?: string; apiKey?: string }) {
  const [busy, setBusy] = useState(false)
  const open = async () => {
    let url = trailerSearchUrl(item.title, year)
    const cacheKey = `${kind}:${item.tmdbId ?? item.title.toLowerCase()}:${year ?? ''}`
    if (apiKey?.trim() && isTauriHost()) {
      let key = found.get(cacheKey)
      if (key === undefined) {
        setBusy(true)
        try {
          const r = await window.ipcRenderer.invoke('tmdb:trailer', apiKey.trim(), kind, item.tmdbId || null, item.title, year ?? null, getLanguage()) as { ok: boolean; data?: { key: string } | null }
          key = r?.ok ? r.data?.key ?? null : null
          if (r?.ok) found.set(cacheKey, key)
        } catch {
          key = null
        } finally {
          setBusy(false)
        }
      }
      if (key) url = youtubeUrl(key)
    }
    if (isTauriHost()) void invoke('updates:open-url', url)
    else window.open(url, '_blank', 'noopener')
  }
  return (
    <button type="button" className="secondary-btn" onClick={open} disabled={busy} title={t('Opens the trailer on YouTube')}>
      <LinkIcon size={14} />{t('Trailer')}
    </button>
  )
}
