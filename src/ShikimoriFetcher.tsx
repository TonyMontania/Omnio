// Shikimori metadata fetcher — free, no key. Covers anime, manga, manhwa,
// manhua and light novels, with Russian names alongside the usual ones.

import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { shikimoriPoster, shikimoriTitle, shikimoriToPatch, type ShikimoriEntry } from './utils/shikimori'
import { t } from './i18n'

interface Props {
  initialQuery: string
  kind: 'anime' | 'manga'
  categoryId: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

export default function ShikimoriFetcher({ initialQuery, kind, categoryId, onApply, onClose }: Props) {
  const search = async (q: string): Promise<FetcherResult<ShikimoriEntry>> => {
    const r = await window.ipcRenderer.invoke('shikimori:search', q, kind)
    return r?.ok ? { ok: true, data: r.data as ShikimoriEntry[] } : { ok: false, error: r?.error ?? t('Search failed') }
  }

  const apply = async (e: ShikimoriEntry) => {
    const coverUrl = shikimoriPoster(e)
    const coverPath = coverUrl
      ? await downloadImageAsset(coverUrl, categoryId, 'cover', assetBasename(shikimoriTitle(e) || e.id, 'cover')) as string | null
      : null
    onApply(shikimoriToPatch(e, kind), coverPath || undefined)
    onClose()
  }

  return (
    <FetcherModal<ShikimoriEntry>
      title={kind === 'anime' ? t('Shikimori · Anime') : t('Shikimori · Manga')}
      hint={t('Free, no API key. Applying overwrites title, alt titles, cover, dates, genres and episode, volume, studio or author details. Rating, notes and your progress are left alone.')}
      placeholder={t('Search {kind}…', { kind })}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(e) => {
        const count = kind === 'anime' ? e.episodes : e.volumes || e.chapters
        const sub = [
          e.russian || null,
          e.kind ? e.kind.replace(/_/g, ' ').toUpperCase() : null,
          (e.airedOn?.date ?? '').slice(0, 4) || null,
          count ? (kind === 'anime' ? t('{n} eps', { n: count }) : e.volumes ? t('{n} vols', { n: count }) : t('{n} ch.', { n: count })) : null,
        ].filter(Boolean).join(' · ')
        return { key: e.id, title: shikimoriTitle(e), sub, thumbUrl: shikimoriPoster(e), alt: [e.name, e.english, e.japanese, e.russian, ...(e.synonyms ?? [])], year: e.airedOn?.date }
      }}
    />
  )
}
