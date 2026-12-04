// The status label and the people (authors, directors, developers,
// studios, artist) of any item, whatever library it is in.

import type { Item } from '../types'
import { getAnimeStatus, getBookStatus, getGameStatus, getMangaStatus, getSeriesStatus, VN_STATUS_OPTIONS } from '../types'

export function statusOf(it: Item): string {
  if (it.gameStatus) return getGameStatus(it.gameStatus).label
  if (it.watchStatus) return getAnimeStatus(it.watchStatus).label
  if (it.seriesStatus) return getSeriesStatus(it.seriesStatus).label
  if (it.mangaStatus) return getMangaStatus(it.mangaStatus).label
  if (it.bookStatus) return getBookStatus(it.bookStatus).label
  if (it.visualNovelStatus) return VN_STATUS_OPTIONS.find((o) => o.value === it.visualNovelStatus)?.label ?? ''
  return ''
}

export const peopleOf = (it: Item) => [...new Set([
  ...(it.authors ?? []), ...(it.directors ?? []), ...(it.devs ?? []), ...(it.studios ?? []),
  ...(it.artist ? [it.artist] : []),
].map((p) => p.trim()).filter(Boolean))]

/** Your review, from whichever library field holds it. */
export const reviewOf = (it: Item) => it.gameReview ?? it.movieReview ?? it.seriesReview ?? it.animeReview ?? it.mangaReview ?? it.bookReview ?? it.vnReview ?? it.musicReview
