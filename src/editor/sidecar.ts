import type { AnyItem } from '../types'

export const SIDECAR_FIELDS = ['pinnedAt', 'anilistId', 'anilistCheckedAt', 'nextAiring', 'tmdbId', 'tmdbCheckedAt', 'notifiedEpisode', 'mangaupdatesId', 'mangaupdatesCheckedAt', 'latestChapter', 'imdbId', 'externalRatings', 'discogsId', 'discogsPrice', 'vnTranslations', 'vnTranslationsCheckedAt'] as const satisfies readonly (keyof AnyItem)[]

export function withSidecarFields<T extends AnyItem>(oldItem: AnyItem | undefined, built: T): T {
  if (!oldItem) return built
  const next = { ...built } as Record<string, unknown>
  const old = oldItem as unknown as Record<string, unknown>
  for (const key of SIDECAR_FIELDS) {
    if (old[key] !== undefined && next[key] === undefined) next[key] = old[key]
  }
  return next as T
}
