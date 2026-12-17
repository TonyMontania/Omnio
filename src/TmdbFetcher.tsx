// TMDb (The Movie Database) metadata fetcher — Movies and TV Series.
// Two-step flow: search a title, pick a hit, then fetch full details so we
// can populate the editor with cover, banner, cast, crew, seasons, etc.

import { BACK_URL, detailsToPatch, POSTER_URL, THUMB_URL, type Details, type Hit, type Kind } from './utils/tmdb'
import { useMemo } from 'react'
import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { t } from './i18n'

interface Props {
  apiKey?: string
  initialQuery: string
  kind: Kind
  categoryId: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string, hints?: { suggestedTags?: string[] }) => void
  onClose: () => void
}
export default function TmdbFetcher({ apiKey, initialQuery, kind, categoryId, onApply, onClose }: Props) {
  const keyLooksSet = useMemo(() => (apiKey ?? '').trim().length >= 20, [apiKey])

  const search = async (q: string): Promise<FetcherResult<Hit>> => {
    const r = await window.ipcRenderer.invoke('tmdb:search', apiKey, q, kind)
    return r?.ok ? { ok: true, data: r.data as Hit[] } : { ok: false, error: r?.error ?? t('Search failed') }
  }

  const apply = async (h: Hit) => {
    const r = await window.ipcRenderer.invoke('tmdb:details', apiKey, kind, h.id)
    if (!r?.ok) throw new Error(r?.error ?? t('Request failed'))
    const d = r.data as Details

    const title = (d as { title?: string; name?: string }).title || (d as { name?: string }).name || h.title || h.name || ''
    const coverUrl = POSTER_URL(d.poster_path)
    const bannerUrl = BACK_URL(d.backdrop_path)
    const coverPath = coverUrl
      ? await downloadImageAsset( coverUrl, categoryId, 'cover', assetBasename(title, 'cover')) as string | null
      : null
    const bannerPath = bannerUrl
      ? await downloadImageAsset( bannerUrl, categoryId, 'banner', assetBasename(title, 'banner')) as string | null
      : null

    // TMDb keywords: freeform "spy thriller, cold war, nuclear paranoia".
    // Movies use `keywords.keywords[]`; TV series use `keywords.results[]`.
    // Cap at 15 so the suggestion strip doesn't dominate the editor.
    const kwSource = kind === 'movie' ? (d.keywords?.keywords ?? []) : (d.keywords?.results ?? [])
    const kwNames = kwSource.map((k) => k.name).filter(Boolean).slice(0, 15)
    onApply(
      detailsToPatch(kind, d),
      coverPath || undefined,
      bannerPath || undefined,
      kwNames.length > 0 ? { suggestedTags: kwNames } : undefined,
    )
    onClose()
  }

  return (
    <FetcherModal<Hit>
      title={kind === 'movie' ? t('TMDb · Movies') : t('TMDb · TV Series')}
      disabled={!keyLooksSet}
      disabledMessage={
        <>{t('Set your TMDb API key in Settings → Data → Integrations first. Register a free one at')}{' '}<code>themoviedb.org/settings/api</code>{' '}{t('(takes ~2 minutes).')}</>
      }
      hint={
        <>{t('Applying overwrites the standard fields (title, description, cover, banner,{value}). Rating, notes, watch status and personal history are left alone.', { value: kind === 'movie'
          ? t(' release date, directors, writers, cast, production companies, genres, runtime, franchise, content rating (MPAA)')
          : t(' first-aired date, aired range, showrunners, directors, writers, cast, network, country, language, genres, format, seasons, total episodes, content rating (TV-MA…)') })}</>
      }
      placeholder={kind === 'movie' ? t('Search movies…') : t('Search TV series…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(h) => {
        const t = h.title || h.name || ''
        const y = (h.release_date || h.first_air_date || '').slice(0, 4)
        const sub = [y, h.vote_average ? `★ ${h.vote_average.toFixed(1)}` : null].filter(Boolean).join(' · ')
        return {
          key: h.id,
          title: t,
          sub,
          thumbUrl: THUMB_URL(h.poster_path) ?? undefined,
          desc: h.overview,
          alt: [h.original_title, h.original_name],
          year: y,
        }
      }}
    />
  )
}
