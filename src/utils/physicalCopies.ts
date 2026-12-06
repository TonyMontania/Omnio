// Boxed copies of games: option lists for the editor and the
// collection grouped by console.

import type { AnyItem } from '../types'
import type { CopyCompleteness, CopyCondition, CopyFormat, CopyRegion, PhysicalCopy } from '../types/entities'
import { tk } from '../i18n'

export const REGIONS: { value: CopyRegion; label: string }[] = [
  { value: 'ntsc-u', label: tk('NTSC-U (Americas)') },
  { value: 'pal', label: tk('PAL (Europe, Oceania)') },
  { value: 'ntsc-j', label: tk('NTSC-J (Japan)') },
  { value: 'ntsc-c', label: tk('NTSC-C (China)') },
  { value: 'asia', label: tk('Asia') },
  { value: 'region-free', label: tk('Region free') },
  { value: 'other', label: tk('Other region') },
]

export const FORMATS: { value: CopyFormat; label: string }[] = [
  { value: 'disc', label: tk('Disc') },
  { value: 'cartridge', label: tk('Cartridge') },
  { value: 'card', label: tk('Game card') },
  { value: 'floppy', label: tk('Floppy / tape') },
  { value: 'other', label: tk('Other format') },
]

export const COMPLETENESS: { value: CopyCompleteness; label: string }[] = [
  { value: 'sealed', label: tk('Sealed') },
  { value: 'cib', label: tk('Complete in box') },
  { value: 'no-manual', label: tk('Box, no manual') },
  { value: 'loose', label: tk('Loose (game only)') },
  { value: 'box-only', label: tk('Box only') },
]

export const CONDITIONS: { value: CopyCondition; label: string }[] = [
  { value: 'mint', label: tk('Mint') },
  { value: 'very-good', label: tk('Very good') },
  { value: 'good', label: tk('Good') },
  { value: 'fair', label: tk('Fair') },
  { value: 'poor', label: tk('Poor') },
]

export const labelOf = <V extends string>(list: { value: V; label: string }[], v?: V) => list.find((o) => o.value === v)?.label

export interface ShelfEntry { item: AnyItem; copy: PhysicalCopy }
export interface Shelf { platform: string; entries: ShelfEntry[] }

/**
 * Every copy grouped by console, biggest shelf first. A copy without a
 * console falls back to the game's only platform, else "No console".
 */
export function shelvesByPlatform(items: AnyItem[], noPlatform: string): Shelf[] {
  const map = new Map<string, ShelfEntry[]>()
  for (const item of items) {
    if (item.categoryId !== 'videojuegos') continue
    for (const copy of item.physicalCopies ?? []) {
      const platform = copy.platform?.trim() || (item.platforms?.length === 1 ? item.platforms[0] : '') || noPlatform
      const list = map.get(platform) ?? []
      list.push({ item, copy })
      map.set(platform, list)
    }
  }
  return [...map.entries()]
    .map(([platform, entries]) => ({ platform, entries: entries.sort((a, b) => a.item.title.localeCompare(b.item.title)) }))
    .sort((a, b) => b.entries.length - a.entries.length || a.platform.localeCompare(b.platform))
}

/** "PS2 · PAL · Complete in box · Very good", translated. */
export function copySummary(copy: PhysicalCopy, translate: (s: string) => string): string {
  return [
    copy.platform,
    labelOf(REGIONS, copy.region),
    labelOf(FORMATS, copy.format),
    labelOf(COMPLETENESS, copy.completeness),
    labelOf(CONDITIONS, copy.condition),
  ].filter(Boolean).map((s, i) => (i === 0 && copy.platform ? s! : translate(s!))).join(' · ')
}
