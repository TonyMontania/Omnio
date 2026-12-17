// IGDB (Twitch) fetcher for Games. Single search returns full metadata,
// cover, first artwork/screenshot as banner, dev+pub splits, platforms,
// genres, franchises, release date and rating.

import { gameToPatch, IMG, type Game } from './utils/igdb'
import { useMemo } from 'react'
import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { t } from './i18n'

interface Props {
  clientId?: string
  clientSecret?: string
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string, hints?: { parentGameTitle?: string; suggestedTags?: string[] }) => void
  onClose: () => void
}
export default function IgdbFetcher({ clientId, clientSecret, initialQuery, onApply, onClose }: Props) {
  const authReady = useMemo(
    () => (clientId ?? '').trim().length > 8 && (clientSecret ?? '').trim().length > 8,
    [clientId, clientSecret],
  )

  const search = async (q: string): Promise<FetcherResult<Game>> => {
    const r = await window.ipcRenderer.invoke('igdb:search', clientId, clientSecret, q)
    if (!r?.ok) return { ok: false, error: r?.error ?? t('Search failed') }
    // Re-sort by rating count so the main game surfaces above DLCs /
    // bundles / region variants that IGDB's own relevance mixes in.
    const games = (r.data as Game[]).slice().sort((a, b) => (b.total_rating_count ?? 0) - (a.total_rating_count ?? 0))
    return { ok: true, data: games }
  }

  const apply = async (g: Game) => {
    const coverUrl = g.cover?.image_id ? IMG(g.cover.image_id, 't_cover_big') : null
    const bannerId = g.artworks?.[0]?.image_id ?? g.screenshots?.[0]?.image_id
    const bannerUrl = bannerId ? IMG(bannerId, 't_1080p') : null

    const coverPath = coverUrl
      ? await downloadImageAsset( coverUrl, 'videojuegos', 'cover', assetBasename(g.name, 'cover')) as string | null
      : null
    const bannerPath = bannerUrl
      ? await downloadImageAsset( bannerUrl, 'videojuegos', 'banner', assetBasename(g.name, 'banner')) as string | null
      : null

    console.log('[IGDB] game:', g.name, '| age_ratings:', g.age_ratings, '| category:', g.category, '| parent_game:', g.parent_game)
    // `themes` is excluded — it already goes into `genres`, adding it
    // here would show the same values twice in the tag suggestion panel.
    const tagPool = [
      ...(g.player_perspectives ?? []).map((x) => x.name),
      ...(g.game_modes ?? []).map((x) => x.name),
      ...(g.keywords ?? []).map((x) => x.name).slice(0, 8),
    ].filter(Boolean)
    onApply(
      gameToPatch(g),
      coverPath || undefined,
      bannerPath || undefined,
      {
        ...(g.parent_game?.name ? { parentGameTitle: g.parent_game.name } : {}),
        ...(tagPool.length > 0 ? { suggestedTags: Array.from(new Set(tagPool)) } : {}),
      },
    )
    onClose()
  }

  return (
    <FetcherModal<Game>
      title={t('IGDB · Games')}
      disabled={!authReady}
      disabledMessage={
        <>{t('Set your IGDB Client ID + Client Secret in Settings → Data → Integrations first. Get them free at')}{' '}<code>dev.twitch.tv/console/apps</code>{' '}{t('(create an app, category "Application Integration", redirect URL')}{' '}<code>http://localhost</code>).</>
      }
      hint={
        <>{t('Applying overwrites title, alternative titles, description (summary + storyline), cover, banner (first artwork or screenshot), release date, developers, publishers, platforms, genres + themes, franchise/series and age rating (ESRB, falls back to PEGI). Rating, time played, achievements, notes and status are left alone.')}</>
      }
      placeholder={t('Search a game…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(g) => {
        const y = g.first_release_date ? new Date(g.first_release_date * 1000).getFullYear() : null
        const inv = g.involved_companies ?? []
        const devs = inv.filter((c) => c.developer && c.company?.name).map((c) => c.company!.name).slice(0, 2)
        const sub = [
          y,
          devs.join(' · ') || null,
          g.total_rating ? `★ ${(g.total_rating / 10).toFixed(1)}` : null,
        ].filter(Boolean).join(' · ')
        return {
          key: g.id,
          title: g.name,
          sub,
          thumbUrl: g.cover?.image_id ? IMG(g.cover.image_id, 't_cover_big') : undefined,
          desc: g.summary,
          alt: (g.alternative_names ?? []).map((a) => a.name),
          year: y,
        }
      }}
    />
  )
}
