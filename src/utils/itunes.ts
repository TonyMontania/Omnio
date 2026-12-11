// iTunes Search albums: Apple serves album artwork at any size, so the
// 100 px thumbnail address is rewritten to ask for the 3000 px original.

import type { AnyItem } from '../types'

export interface ItunesAlbum {
  collectionId: number
  collectionName?: string
  artistName?: string
  artworkUrl100?: string
  releaseDate?: string
  primaryGenreName?: string
  trackCount?: number
  copyright?: string
}

export const HIGH_RES = 3000

/** The artwork address at another size (the last path part is "100x100bb.jpg"). */
export function artworkAt(url: string, size: number): string {
  return url.replace(/\/\d+x\d+(bb)?(-\d+)?\.(jpg|png|webp)$/i, `/${size}x${size}bb.jpg`)
}

/** "℗ 1997 XL Recordings Ltd" → "XL Recordings Ltd". */
export function labelOf(copyright?: string): string | undefined {
  const s = copyright?.replace(/^[℗©\s]*(\(?[PC]\)\s*)?(\d{4}[,\s]*)?(under (exclusive )?licen[cs]e to\s+)?/i, '').trim()
  return s || undefined
}

export function albumPatch(a: ItunesAlbum): Partial<AnyItem> {
  return {
    title: a.collectionName,
    artist: a.artistName,
    releaseYear: a.releaseDate?.slice(0, 4),
    label: labelOf(a.copyright),
    genres: a.primaryGenreName && a.primaryGenreName !== 'Music' ? [a.primaryGenreName] : undefined,
  }
}
