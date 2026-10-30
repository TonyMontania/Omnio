// Image files that belong to an item: saving uploaded images as asset
// files when the item is saved, and finding the files an edit left
// unused so they can be deleted.

import type { AnyItem } from '../types'
import { assetBasename } from '../utils/files'
import type { SaveImage } from './loadLibrary'

/** A relative path under assets/ — not a data URL, remote URL, or blob:/file: link. */
export function isLocalAssetPath(val: string | undefined | null): val is string {
  if (!val) return false
  return !/^(data:|https?:|file:|blob:|omnio-asset:)/i.test(val)
}

/**
 * Saves every image the item holds as a `data:` URL (fresh uploads) to an
 * asset file named after the item; paths that are already files stay as
 * they are. If a save fails the data URL is kept so nothing is lost.
 */
export async function persistItemImages(item: AnyItem, saveImage: SaveImage): Promise<AnyItem> {
  const t = item.title
  const cat = item.categoryId
  const persist = async <T extends string | undefined>(val: T, kind: string, basename?: string): Promise<T> => {
    if (!val || !val.startsWith('data:')) return val
    const rel = await saveImage(cat, kind, val, basename)
    return (typeof rel === 'string' ? rel : val) as T
  }
  const each = async <E>(list: E[] | undefined, fn: (entry: E, i: number) => Promise<E>) =>
    list && list.length > 0 ? Promise.all(list.map(fn)) : list

  return {
    ...item,
    cover: await persist(item.cover, 'cover', assetBasename(t, 'cover')),
    bannerImage: await persist(item.bannerImage, 'banner', assetBasename(t, 'banner')),
    bannerImage2: await persist(item.bannerImage2, 'banner', assetBasename(t, 'banner', 2)),
    logoImage: await persist(item.logoImage, 'logo', assetBasename(t, 'logo')),
    volumeCovers: await each(item.volumeCovers, async (v) => ({ ...v, cover: await persist(v.cover, 'volume', assetBasename(t, 'volume', v.number)) })),
    singleCovers: await each(item.singleCovers, async (s) => ({ ...s, cover: await persist(s.cover, 'single', assetBasename(t, 'single', s.name)) })),
    editions: await each(item.editions, async (e) => ({ ...e, cover: await persist(e.cover, 'edition', assetBasename(t, 'edition', e.name)) })),
    vnCharacters: await each(item.vnCharacters, async (c, i) => ({ ...c, image: await persist(c.image, 'character', assetBasename(t, 'char', c.name || i + 1)) })),
    vnCovers: await each(item.vnCovers, async (v, i) => ({ ...v, path: await persist(v.path, 'cover', assetBasename(t, 'cover', v.releaseTitle || i + 1)) })),
    vnScreenshots: await each(item.vnScreenshots, async (s, i) => ({ ...s, path: await persist(s.path, 'screenshot', assetBasename(t, 'screen', i + 1)) })),
  }
}

/** Asset files the old version of an item used that the new version no longer does. */
export function findOrphanedItemAssets(oldItem: AnyItem | undefined, newItem: AnyItem): string[] {
  if (!oldItem) return []
  const orphans: string[] = []
  const check = (oldVal: string | undefined, newVal: string | undefined) => {
    if (isLocalAssetPath(oldVal) && oldVal !== newVal) orphans.push(oldVal)
  }
  check(oldItem.cover, newItem.cover)
  check(oldItem.bannerImage, newItem.bannerImage)
  check(oldItem.bannerImage2, newItem.bannerImage2)
  check(oldItem.logoImage, newItem.logoImage)
  // Covers inside lists: removed entries, or entries whose cover changed.
  const listCovers = <E extends { id: string; cover?: string }>(oldList: E[] | undefined, newList: E[] | undefined) => {
    for (const oldE of oldList ?? []) {
      const newE = newList?.find((e) => e.id === oldE.id)
      check(oldE.cover, newE?.cover)
    }
  }
  listCovers(oldItem.volumeCovers, newItem.volumeCovers)
  listCovers(oldItem.singleCovers, newItem.singleCovers)
  listCovers(oldItem.editions, newItem.editions)
  return orphans
}
