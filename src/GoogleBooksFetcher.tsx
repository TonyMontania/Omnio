// Google Books metadata for Books, with more Spanish editions than other
// sources. Searches in the app's language first; the free API key in
// Settings → Integrations is optional but avoids Google's shared quota.

import { useState } from 'react'
import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { coverOf, thumbOf, volumePatch, type GbVolume } from './utils/googleBooks'
import { getLanguage, t } from './i18n'

interface Props {
  apiKey?: string
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

const message = (e: unknown) => String(e instanceof Error ? e.message : e)

export default function GoogleBooksFetcher({ apiKey, initialQuery, onApply, onClose }: Props) {
  const [onlyMine, setOnlyMine] = useState(getLanguage() !== 'en')
  const lang = onlyMine ? getLanguage() : null

  const search = async (query: string): Promise<FetcherResult<GbVolume>> => {
    try {
      const data = await window.ipcRenderer.invoke('googlebooks:search', query, apiKey || null, lang) as GbVolume[]
      return { ok: true, data: data.filter((v) => v.id && v.volumeInfo?.title) }
    } catch (e) {
      return { ok: false, error: message(e) }
    }
  }

  const apply = async (hit: GbVolume) => {
    const full = await window.ipcRenderer.invoke('googlebooks:volume', hit.id, apiKey || null).catch(() => hit) as GbVolume
    const image = coverOf(full) ?? coverOf(hit)
    const title = full.volumeInfo?.title ?? hit.volumeInfo?.title
    const coverPath = image
      ? await downloadImageAsset(image, 'libros', 'cover', assetBasename(title, 'cover')) as string | null
      : null
    onApply(volumePatch(full.volumeInfo ? full : hit) as Partial<Item>, coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<GbVolume>
      title={t('Google Books')}
      hint={<>
        {t('Applying fills title, authors, publisher, description, year, pages, ISBN, genres and cover. Reading status, rating and notes are left alone.')}
        {getLanguage() !== 'en' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6 }}>
            <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} />
            {t('Only editions in my language')}
          </label>
        )}
      </>}
      placeholder={t('Search a book…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(v) => {
        const i = v.volumeInfo ?? {}
        return {
          key: v.id,
          title: [i.title, i.subtitle].filter(Boolean).join(': '),
          sub: [i.authors?.slice(0, 2).join(', '), i.publisher, i.publishedDate?.slice(0, 4), i.pageCount ? `${i.pageCount} p` : null, i.language?.toUpperCase()].filter(Boolean).join(' · '),
          thumbUrl: thumbOf(v),
          alt: [i.title],
          year: i.publishedDate,
        }
      }}
    />
  )
}
