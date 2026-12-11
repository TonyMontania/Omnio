// Moving the collection libraries' fields in and out of the editor. The
// editor keeps them in one state object (`collectible`) instead of one
// state per field.

import { COLLECTIBLE_KEYS, type CollectibleFields } from '../types/collectibles'

/** The collection fields of an item, for loading it into the editor. */
export function pickCollectible(item: CollectibleFields): CollectibleFields {
  const out: Record<string, unknown> = {}
  for (const k of COLLECTIBLE_KEYS) if (item[k] !== undefined) out[k] = item[k]
  return out as CollectibleFields
}

/** The fields as they are saved: text trimmed, empty values left out. */
export function cleanCollectible(c: CollectibleFields): CollectibleFields {
  const out: Record<string, unknown> = {}
  for (const k of COLLECTIBLE_KEYS) {
    const v = c[k]
    if (v === undefined || v === null) continue
    if (typeof v === 'string') {
      if (v.trim()) out[k] = v.trim()
    } else if (Array.isArray(v)) {
      const list = (v as unknown[]).filter((x) => typeof x !== 'string' || x.trim())
      if (list.length > 0) out[k] = list
    } else {
      out[k] = v
    }
  }
  return out as CollectibleFields
}
