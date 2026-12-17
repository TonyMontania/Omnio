// Dispatch component for the eight per-category detail modals.
//
// One `viewing: AnyItem | null` state slot flows through this router.
// It calls a single type guard per branch (`isGameItem`, `isMusicItem`, …)
// and hands the matching item to the right modal.

import { lazy, Suspense } from 'react'
import { DetailDeleteContext } from './detail/detailDeleteContext'
import type { AnyItem, Collection, Track, MusicArtist, FranchiseSection, FranchiseGraph } from '../types'
import {
  isGameItem, isMusicItem, isMangaItem, isAnimeItem,
  isMovieItem, isSeriesItem, isBookItem, isVnItem, isCollectibleItem,
} from '../types'
import { isAnimeLikeCategory } from '../categories'
import { isMangaLike } from '../types'
import type { CollectionPart, TmdbCollection } from '../utils/tmdbCollection'
import type { FranchiseMedia } from '../utils/watchOrder'

const GameDetailModal        = lazy(() => import('../GameDetailModal'))
const MusicDetailModal       = lazy(() => import('../MusicDetailModal'))
const MangaDetailModal       = lazy(() => import('../MangaDetailModal'))
const MovieDetailModal       = lazy(() => import('../MovieDetailModal'))
const AnimeDetailModal       = lazy(() => import('../AnimeDetailModal'))
const SeriesDetailModal      = lazy(() => import('../SeriesDetailModal'))
const BookDetailModal        = lazy(() => import('../BookDetailModal'))
const VisualNovelDetailModal = lazy(() => import('../VisualNovelDetailModal'))
const CollectibleDetailModal = lazy(() => import('../collectibles/CollectibleDetailModal'))

export interface DetailModalRouterProps {
  viewing: AnyItem | null
  items: AnyItem[]
  collections: Collection[]
  onClose: () => void
  onEdit: () => void
  onDuplicate: () => void
  /** Deletes the item shown, after the usual confirmation. */
  onDelete?: () => void
  /** Refreshes a game's unlocks from the player's accounts (when linked). */
  onSyncAchievements?: () => Promise<void>
  onNavigate: (id: string) => void
  onOpenCrossLibraryFranchise?: (franchise: string) => void
  franchiseSections?: Record<string, FranchiseSection[]>
  franchiseViewMode?: Record<string, 'year' | 'sections' | 'graph'>
  franchiseGraphs?: Record<string, FranchiseGraph>
  onSaveTrackLyrics: (item: AnyItem, trackId: string, lyrics: string) => void
  /** Saves a change made from a detail view. */
  onPatchItem?: (item: AnyItem, patch: Partial<AnyItem>) => void
  tmdbApiKey?: string
  onAddFromCollection?: (part: CollectionPart, collection?: TmdbCollection) => Promise<void>
  onAddFromWatchOrder?: (media: FranchiseMedia) => Promise<void>
}

function groupsFor(item: AnyItem, collections: Collection[]): Collection[] {
  return collections.filter((c) => c.categoryId === item.categoryId && c.itemIds.includes(item.id))
}

export default function DetailModalRouter(props: DetailModalRouterProps) {
  const { viewing, items, collections, onClose, onEdit, onDuplicate, onDelete, onSyncAchievements, onNavigate, onOpenCrossLibraryFranchise, franchiseSections, franchiseViewMode, franchiseGraphs, onSaveTrackLyrics, onPatchItem, tmdbApiKey, onAddFromCollection, onAddFromWatchOrder } = props
  if (!viewing) return null
  const ox = onOpenCrossLibraryFranchise
  const secs = viewing.franchise ? franchiseSections?.[viewing.franchise] : undefined
  const mode = viewing.franchise ? franchiseViewMode?.[viewing.franchise] : undefined
  const graph = viewing.franchise ? franchiseGraphs?.[viewing.franchise] : undefined

  const wrap = (child: React.ReactElement) => (
    <DetailDeleteContext.Provider value={onDelete ?? null}>
      <Suspense fallback={null}>{child}</Suspense>
    </DetailDeleteContext.Provider>
  )

  if (isGameItem(viewing)) {
    return wrap(
      <GameDetailModal
        item={viewing}
        onSyncAchievements={onSyncAchievements}
        groups={groupsFor(viewing, collections)}
        allGames={items.filter((i) => i.categoryId === 'videojuegos')}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onOpenCrossLibraryFranchise={ox}
        franchiseSections={secs}
        franchiseViewMode={mode}
        franchiseGraph={graph}
      />,
    )
  }

  if (isMusicItem(viewing)) {
    return wrap(
      <MusicDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allMusic={items.filter((i) => i.categoryId === 'musica')}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onSaveTrackLyrics={(trackId, lyrics) => onSaveTrackLyrics(viewing, trackId, lyrics)}
      />,
    )
  }

  if (isMovieItem(viewing)) {
    return wrap(
      <MovieDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allMovies={items.filter((i) => i.categoryId === 'peliculas')}
        tmdbApiKey={tmdbApiKey}
        onAddFromCollection={onAddFromCollection}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onOpenCrossLibraryFranchise={ox}
        franchiseSections={secs}
        franchiseViewMode={mode}
        franchiseGraph={graph}
      />,
    )
  }

  if (isAnimeItem(viewing)) {
    return wrap(
      <AnimeDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allAnime={items.filter((i) => isAnimeLikeCategory(i.categoryId))}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onOpenCrossLibraryFranchise={ox}
        franchiseSections={secs}
        franchiseViewMode={mode}
        franchiseGraph={graph}
        onAddFromWatchOrder={onAddFromWatchOrder}
      />,
    )
  }

  if (isSeriesItem(viewing)) {
    return wrap(
      <SeriesDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allSeries={items.filter((i) => i.categoryId === 'series')}
        tmdbApiKey={tmdbApiKey}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onOpenCrossLibraryFranchise={ox}
        franchiseSections={secs}
        franchiseViewMode={mode}
        franchiseGraph={graph}
      />,
    )
  }

  if (isMangaItem(viewing)) {
    return wrap(
      <MangaDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allManga={items.filter((i) => isMangaLike(i.categoryId))}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onOpenCrossLibraryFranchise={ox}
        franchiseSections={secs}
        franchiseViewMode={mode}
        franchiseGraph={graph}
      />,
    )
  }

  if (isBookItem(viewing)) {
    return wrap(
      <BookDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allBooks={items.filter((i) => i.categoryId === 'libros')}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onOpenCrossLibraryFranchise={ox}
        franchiseSections={secs}
        franchiseViewMode={mode}
        franchiseGraph={graph}
      />,
    )
  }

  if (isVnItem(viewing)) {
    return wrap(
      <VisualNovelDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allVns={items.filter((i) => i.categoryId === 'visual_novels')}
        onClose={onClose}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        allItems={items}
        onPatch={onPatchItem ? (patch) => onPatchItem(viewing, patch) : undefined}
      />,
    )
  }

  if (isCollectibleItem(viewing)) {
    return wrap(
      <CollectibleDetailModal
        item={viewing}
        groups={groupsFor(viewing, collections)}
        allItems={items}
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onNavigate={onNavigate}
        onPatch={onPatchItem ? (patch) => onPatchItem(viewing, patch) : undefined}
      />,
    )
  }

  return null
}

export type OnSaveTrackLyrics = (item: AnyItem, trackId: string, lyrics: string) => void
export type { Track, MusicArtist }
