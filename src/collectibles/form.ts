import { COLLECTIBLE_KEYS, type CollectibleFields } from '../types/collectibles'

export function pickCollectible(item: CollectibleFields): CollectibleFields {
  const out: Record<string, unknown> = {}
  for (const k of COLLECTIBLE_KEYS) if (item[k] !== undefined) out[k] = item[k]
  return out as CollectibleFields
}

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
