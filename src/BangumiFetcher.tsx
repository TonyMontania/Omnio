// Bangumi (bgm.tv) metadata fetcher — free, no key. The best source for
// donghua and Chinese animation, manhua and novels. Search by the
// Chinese or Japanese name: romanised names rarely match.

import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { bangumiToPatch, cleanSummary, type BangumiSubject } from './utils/bangumi'
import { t } from './i18n'

interface Props {
  initialQuery: string
  kind: 'anime' | 'manga'
  categoryId: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

export default function BangumiFetcher({ initialQuery, kind, categoryId, onApply, onClose }: Props) {
  const search = async (q: string): Promise<FetcherResult<BangumiSubject>> => {
    const r = await window.ipcRenderer.invoke('bangumi:search', q, kind)
    return r?.ok ? { ok: true, data: r.data as BangumiSubject[] } : { ok: false, error: r?.error ?? t('Search failed') }
  }

  const apply = async (s: BangumiSubject) => {
    const coverUrl = s.images?.large || s.images?.common
    const coverPath = coverUrl
      ? await downloadImageAsset(coverUrl, categoryId, 'cover', assetBasename(s.name || String(s.id), 'cover')) as string | null
      : null
    onApply(bangumiToPatch(s, kind), coverPath || undefined)
    onClose()
  }

  return (
    <FetcherModal<BangumiSubject>
      title={kind === 'anime' ? t('Bangumi · Animation') : t('Bangumi · Books')}
      hint={t('Free, no API key. Best for donghua, manhua and Chinese novels; search with the Chinese or Japanese name. Applying overwrites title, alt titles, description, cover, dates and episode, volume, studio or author details. Rating, notes and your progress are left alone.')}
      placeholder={t('Search {kind}…', { kind })}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(s) => {
        const count = kind === 'anime' ? (s.total_episodes || s.eps) : s.volumes
        const sub = [
          s.name_cn && s.name_cn !== s.name ? s.name_cn : null,
          s.platform || null,
          (s.date ?? '').slice(0, 4) || null,
          count ? (kind === 'anime' ? t('{n} eps', { n: count }) : t('{n} vols', { n: count })) : null,
          s.rating?.score ? `★ ${s.rating.score.toFixed(1)}` : null,
        ].filter(Boolean).join(' · ')
        return { key: String(s.id), title: s.name || s.name_cn || '', sub, thumbUrl: s.images?.small || s.images?.grid, desc: cleanSummary(s.summary), alt: [s.name_cn], year: s.date }
      }}
    />
  )
}
