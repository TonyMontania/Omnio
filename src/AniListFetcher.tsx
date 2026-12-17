// AniList metadata fetcher. Given an anime/manga title, search AniList,
// show a picker of matches, and hand back a shaped Partial<Item> the
// caller can merge into its editor state.

import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import {
  type AniListMedia as Media,
  aniListAnimePatch, aniListCover, aniListMangaPatch, aniListThemeTags, aniListTitle, stripAniListHtml,
} from './utils/anilist'
import { t } from './i18n'

type MediaType = 'ANIME' | 'MANGA' | 'NOVEL'

interface Props {
  initialQuery: string
  kind: MediaType
  categoryId: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string, hints?: { suggestedTags?: string[] }) => void
  onClose: () => void
}

export default function AniListFetcher({ initialQuery, kind, categoryId, onApply, onClose }: Props) {
  const search = async (q: string): Promise<FetcherResult<Media>> => {
    const r = await window.ipcRenderer.invoke('anilist:search', q, kind)
    return r?.ok ? { ok: true, data: r.data as Media[] } : { ok: false, error: r?.error ?? t('Search failed') }
  }

  const apply = async (m: Media) => {
    const title = aniListTitle(m)
    const cover = aniListCover(m)
    const coverPath = cover
      ? await downloadImageAsset(cover, categoryId, 'cover', assetBasename(title, 'cover'))
      : undefined
    const bannerPath = m.bannerImage
      ? await downloadImageAsset(m.bannerImage, categoryId, 'banner', assetBasename(title, 'banner'))
      : undefined
    const patch: Partial<Item> = kind === 'ANIME' ? aniListAnimePatch(m) : aniListMangaPatch(m)
    const themeTags = aniListThemeTags(m)
    onApply(patch, coverPath || undefined, bannerPath || undefined, themeTags.length > 0 ? { suggestedTags: themeTags } : undefined)
    onClose()
  }

  return (
    <FetcherModal<Media>
      title={kind === 'ANIME' ? t('AniList · Anime') : kind === 'NOVEL' ? t('AniList · Light novels') : t('AniList · Manga')}
      hint={
        <>{t('AniList is free and needs no API key. Applying overwrites the standard fields (title, description, cover, banner, dates, episodes/chapters, studios, source, genres). Rating, notes, watch/read status and personal history stay as they are.')}</>
      }
      placeholder={t('Search {value}…', { value: kind === 'ANIME' ? 'anime' : kind === 'NOVEL' ? t('light novels') : 'manga' })}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(m) => {
        const t = m.title.english || m.title.romaji || m.title.native || ''
        const y = m.startDate?.year
        const sub = [
          m.format ? m.format.replace('_', ' ').toLowerCase() : null,
          y,
          kind === 'ANIME' ? (m.episodes ? `${m.episodes} eps` : null) : (m.chapters ? `${m.chapters} ch` : null),
          m.averageScore ? `★ ${(m.averageScore / 10).toFixed(1)}` : null,
        ].filter(Boolean).join(' · ')
        return { key: m.id, title: t, sub, thumbUrl: m.coverImage?.large, desc: stripAniListHtml(m.description), alt: [m.title.romaji, m.title.english, m.title.native, ...(m.synonyms ?? [])], year: y }
      }}
    />
  )
}
