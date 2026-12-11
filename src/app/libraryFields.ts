// Fields the user can hide per library (Settings → Library fields). A
// field is recognized on screen by its label, translated, so the editors
// and detail pages need no extra markup: the item editor hides matching
// field groups, a section with nothing left disappears, and so does a
// tab with nothing left. The list per library comes from the editor
// itself (LIBRARY_FIELDS below); labels are translation keys.

import { t, tk } from '../i18n'
import type { EditorTab } from '../editor/tabLabels'
import type { CategoryId } from '../types/items'

export interface LibraryField {
  tab: EditorTab
  /** The field's label (translation key). */
  label: string
}

/** First piece of text of a label, without hints or counters inside it. */
function labelText(label: Element): string {
  for (const n of Array.from(label.childNodes)) {
    if (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()) return n.textContent.trim()
  }
  return (label as HTMLElement).innerText?.trim().split('\n')[0] ?? ''
}

/**
 * How a field group on screen is named: its own label, else the first
 * label inside it, else the title of the section it sits in.
 */
export function fieldNameOf(group: Element, sectionTitle: string): string {
  const own = group.querySelector(':scope > label')
  if (own) return labelText(own)
  for (const l of Array.from(group.querySelectorAll('label'))) {
    if (l.closest('.field-group') === group) return labelText(l)
  }
  return sectionTitle
}

// Shared by libraries with the same editor.
const PUBLICATION: LibraryField[] = [
  { tab: 'overview', label: tk('Rating') },
  { tab: 'identity', label: tk('Authors') }, { tab: 'identity', label: tk('Artists') }, { tab: 'identity', label: tk('Description') },
  { tab: 'identity', label: tk('Genres') }, { tab: 'identity', label: tk('Alternative titles') }, { tab: 'identity', label: tk('Source') },
  { tab: 'identity', label: tk('Age rating') }, { tab: 'identity', label: tk('Magazine / serialization') }, { tab: 'identity', label: tk('Ownership') },
  { tab: 'identity', label: tk('MangaDex ID') }, { tab: 'identity', label: tk('Physical volumes') }, { tab: 'identity', label: tk('Published in English or Spanish') },
  { tab: 'progress', label: tk('Publication status') }, { tab: 'progress', label: tk('Reading status') }, { tab: 'progress', label: tk('Chapters read') },
  { tab: 'progress', label: tk('Total chapters (if known)') }, { tab: 'progress', label: tk('Volumes read') }, { tab: 'progress', label: tk('Total volumes (if known)') },
  { tab: 'progress', label: tk('Publication date') }, { tab: 'progress', label: tk('Start date (personal)') }, { tab: 'progress', label: tk('Finished on') },
  { tab: 'media', label: tk('Cover') }, { tab: 'media', label: tk('Banner image') }, { tab: 'media', label: tk('Volume covers') }, { tab: 'media', label: tk('Bookmark') },
  { tab: 'history', label: tk('Reading history') }, { tab: 'history', label: tk('Franchise') },
  { tab: 'related', label: tk('Related manga') }, { tab: 'related', label: tk('Recommendations') }, { tab: 'related', label: tk('Chapter list?') },
]

// What every collection library (board games, figures, cards) shares.
const COLLECTION_PURCHASE = (tab: EditorTab): LibraryField[] => [
  { tab, label: tk('Price paid') }, { tab, label: tk('Shop') }, { tab, label: tk('Release date') }, { tab, label: tk('Arrived on') },
]
const COLLECTION_RELATED: LibraryField[] = [
  { tab: 'media', label: tk('Cover') },
  { tab: 'related', label: tk('Franchise') }, { tab: 'related', label: tk('Related items') }, { tab: 'related', label: tk('Recommendations') },
]

const ANIME: LibraryField[] = [
  { tab: 'overview', label: tk('Rating') },
  { tab: 'identity', label: tk('Studios') }, { tab: 'identity', label: tk('Description') }, { tab: 'identity', label: tk('Genres') },
  { tab: 'identity', label: tk('Format') }, { tab: 'identity', label: tk('Season aired') }, { tab: 'identity', label: tk('Season year') },
  { tab: 'identity', label: tk('Demographic') }, { tab: 'identity', label: tk('Alternative titles') }, { tab: 'identity', label: tk('Source') },
  { tab: 'identity', label: tk('Age rating') }, { tab: 'identity', label: tk('Ep. duration (min)') }, { tab: 'identity', label: tk('Aired from') },
  { tab: 'identity', label: tk('Aired to') }, { tab: 'identity', label: tk('Favorite episode') }, { tab: 'identity', label: tk('Favorite ep. note') },
  { tab: 'progress', label: tk('Watch status') }, { tab: 'progress', label: tk('Airing status') }, { tab: 'progress', label: tk('Episodes watched') },
  { tab: 'progress', label: tk('Total episodes (if known)') }, { tab: 'progress', label: tk('Start date') }, { tab: 'progress', label: tk('Finished on') },
  { tab: 'media', label: tk('Cover') }, { tab: 'media', label: tk('Banner image') },
  { tab: 'history', label: tk('Watch history') }, { tab: 'history', label: tk('Episode list?') }, { tab: 'history', label: tk('Ratings by episode') },
  { tab: 'related', label: tk('Related anime') }, { tab: 'related', label: tk('Recommendations') }, { tab: 'related', label: tk('Watch order') }, { tab: 'related', label: tk('Same studio') },
  { tab: 'notes', label: tk('Franchise') },
]

// Review, notes, tags… close every editor.
const NOTES: LibraryField[] = [
  { tab: 'notes', label: tk('Review') },
  { tab: 'notes', label: tk('Notes (supports **bold**, *italic*, and "- " lists)') },
  { tab: 'notes', label: tk('Tags') },
  { tab: 'notes', label: tk('Custom fields — your own key/value pairs') },
  { tab: 'notes', label: tk('Adapted from another library item') },
]

export const LIBRARY_FIELDS: Record<CategoryId, LibraryField[]> = {
  videojuegos: [
    { tab: 'overview', label: tk('Rating') }, { tab: 'overview', label: tk('Completion date') },
    { tab: 'identity', label: tk('Developers') }, { tab: 'identity', label: tk('Publishers') }, { tab: 'identity', label: tk('Release date') },
    { tab: 'identity', label: tk('Description') }, { tab: 'identity', label: tk('Platforms') }, { tab: 'identity', label: tk('Copy type') },
    { tab: 'identity', label: tk('Alternative titles') }, { tab: 'identity', label: tk('Genres') }, { tab: 'identity', label: tk('Source') },
    { tab: 'identity', label: tk('Age rating') }, { tab: 'identity', label: tk('Franchise') }, { tab: 'identity', label: tk('Store links') },
    { tab: 'identity', label: tk('On my wishlist') }, { tab: 'identity', label: tk('Purchase log') }, { tab: 'identity', label: tk('Physical copies') }, { tab: 'identity', label: tk('Steam Deck compatibility') }, { tab: 'identity', label: tk('ProtonDB rating') },
    { tab: 'progress', label: tk('Status') }, { tab: 'progress', label: tk('Time played (hours.minutes)') }, { tab: 'progress', label: tk('Achievements unlocked') },
    { tab: 'progress', label: tk('Achievements total') }, { tab: 'progress', label: tk('Achievement list') }, { tab: 'progress', label: tk('Save files') },
    { tab: 'progress', label: tk('Playthroughs / runs') }, { tab: 'progress', label: tk('Speedruns') },
    { tab: 'media', label: tk('Cover') }, { tab: 'media', label: tk('Banner image') }, { tab: 'media', label: tk('Logo image') },
    { tab: 'media', label: tk('Covers') }, { tab: 'media', label: tk('Editions') }, { tab: 'media', label: tk('Screenshots') },
    { tab: 'history', label: tk('Play history') },
    { tab: 'related', label: tk('Has DLC or expansions?') }, { tab: 'related', label: tk('Has addons or packs?') }, { tab: 'related', label: tk('Is this a bundle / collection?') },
    { tab: 'related', label: tk('Related games') }, { tab: 'related', label: tk('Recommendations') },
    ...NOTES,
  ],
  musica: [
    { tab: 'overview', label: tk('Rating') }, { tab: 'overview', label: tk('Completion date') },
    { tab: 'identity', label: tk('Artist') }, { tab: 'identity', label: tk('Alternative titles') }, { tab: 'identity', label: tk('Type') },
    { tab: 'identity', label: tk('Source') }, { tab: 'identity', label: tk('Format') }, { tab: 'identity', label: tk('Vinyl condition') },
    { tab: 'identity', label: tk('Producers') }, { tab: 'identity', label: tk('Release date') }, { tab: 'identity', label: tk('Release year') },
    { tab: 'identity', label: tk('Part of album') },
    { tab: 'progress', label: tk('Listened?') },
    { tab: 'media', label: tk('Cover') },
    { tab: 'history', label: tk('Listen history') },
    { tab: 'related', label: tk('Related albums') }, { tab: 'related', label: tk('Recommendations') }, { tab: 'related', label: tk('Listening note') },
    ...NOTES,
  ],
  peliculas: [
    { tab: 'overview', label: tk('Rating') }, { tab: 'overview', label: tk('Watched on') },
    { tab: 'identity', label: tk('Directors') }, { tab: 'identity', label: tk('Writers') }, { tab: 'identity', label: tk('Cast') },
    { tab: 'identity', label: tk('Production companies') }, { tab: 'identity', label: tk('Distributed by') }, { tab: 'identity', label: tk('Description') },
    { tab: 'identity', label: tk('Genres') }, { tab: 'identity', label: tk('Release date') }, { tab: 'identity', label: tk('Release year') },
    { tab: 'identity', label: tk('Duration (minutes)') }, { tab: 'identity', label: tk('Franchise / Saga (optional)') }, { tab: 'identity', label: tk('Alternative titles') },
    { tab: 'identity', label: tk('Source') }, { tab: 'identity', label: tk('Content rating') },
    { tab: 'progress', label: tk('Watched?') }, { tab: 'progress', label: tk('Times watched (rewatches)') }, { tab: 'progress', label: tk('Where watched') },
    { tab: 'media', label: tk('Cover') }, { tab: 'media', label: tk('Backdrop image') },
    { tab: 'history', label: tk('Watch history') },
    { tab: 'related', label: tk('Related movies') }, { tab: 'related', label: tk('Recommendations') }, { tab: 'related', label: tk('Viewings') }, { tab: 'related', label: tk('Filmography') },
    ...NOTES,
  ],
  series: [
    { tab: 'overview', label: tk('Rating') },
    { tab: 'identity', label: tk('Description') }, { tab: 'identity', label: tk('Directors') }, { tab: 'identity', label: tk('Showrunners') },
    { tab: 'identity', label: tk('Writers') }, { tab: 'identity', label: tk('Cast') }, { tab: 'identity', label: tk('Genres') },
    { tab: 'progress', label: tk('Watch status') }, { tab: 'progress', label: tk('Format') }, { tab: 'progress', label: tk('Network') },
    { tab: 'progress', label: tk('Watched where') }, { tab: 'progress', label: tk('Country') }, { tab: 'progress', label: tk('Language') },
    { tab: 'progress', label: tk('Content rating') }, { tab: 'progress', label: tk('Number of seasons') }, { tab: 'progress', label: tk('Total episodes') },
    { tab: 'progress', label: tk('Episodes watched') }, { tab: 'progress', label: tk('Ep. duration (min)') }, { tab: 'progress', label: tk('First season year') },
    { tab: 'progress', label: tk('Last season year') }, { tab: 'progress', label: tk('Aired from') }, { tab: 'progress', label: tk('Aired to') },
    { tab: 'progress', label: tk('Start date') }, { tab: 'progress', label: tk('Completion date') }, { tab: 'progress', label: tk('Franchise') },
    { tab: 'media', label: tk('Cover') }, { tab: 'media', label: tk('Backdrop image') },
    { tab: 'history', label: tk('Watch history') }, { tab: 'history', label: tk('Season list?') }, { tab: 'history', label: tk('Ratings by season') },
    { tab: 'related', label: tk('Related series') }, { tab: 'related', label: tk('Recommendations') },
    ...NOTES,
  ],
  anime: [...ANIME, ...NOTES],
  donghua: [...ANIME, ...NOTES],
  manga: [...PUBLICATION, ...NOTES],
  manhwa: [...PUBLICATION, ...NOTES],
  manhua: [...PUBLICATION, ...NOTES],
  comics_west: [...PUBLICATION, { tab: 'identity', label: tk('Metron ID') }, ...NOTES],
  light_novels: [{ tab: 'identity', label: tk('Format') }, ...PUBLICATION, ...NOTES],
  libros: [
    { tab: 'overview', label: tk('Status') }, { tab: 'overview', label: tk('Rating') }, { tab: 'overview', label: tk('Completion date') },
    { tab: 'identity', label: tk('Authors') }, { tab: 'identity', label: tk('Format') }, { tab: 'identity', label: tk('Publication status') },
    { tab: 'identity', label: tk('Publisher') }, { tab: 'identity', label: tk('ISBN') }, { tab: 'identity', label: tk('Series / saga') },
    { tab: 'identity', label: tk('Book # in series') }, { tab: 'identity', label: tk('Source') }, { tab: 'identity', label: tk('Translator') },
    { tab: 'identity', label: tk('Description') },
    { tab: 'progress', label: tk('Pages read') }, { tab: 'progress', label: tk('Total pages') }, { tab: 'progress', label: tk('Started reading') },
    { tab: 'progress', label: tk('Reading time') },
    { tab: 'media', label: tk('Cover') },
    { tab: 'history', label: tk('Reading history') },
    { tab: 'related', label: tk('Franchise') }, { tab: 'related', label: tk('Related books') }, { tab: 'related', label: tk('Recommendations') },
    { tab: 'notes', label: tk('Notes per chapter') },
    ...NOTES,
  ],
  tcg_cards: [
    { tab: 'overview', label: tk('Status') }, { tab: 'overview', label: tk('Rating') },
    { tab: 'identity', label: tk('Card game') }, { tab: 'identity', label: tk('Set') }, { tab: 'identity', label: tk('Set code') },
    { tab: 'identity', label: tk('Number') }, { tab: 'identity', label: tk('Rarity') }, { tab: 'identity', label: tk('Type') },
    { tab: 'identity', label: tk('Illustrator') }, { tab: 'identity', label: tk('Description') },
    { tab: 'progress', label: tk('Copies') }, { tab: 'progress', label: tk('Foil') }, { tab: 'progress', label: tk('Condition') },
    { tab: 'progress', label: tk('Language') }, { tab: 'progress', label: tk('Market price') },
    ...COLLECTION_PURCHASE('progress'),
    ...COLLECTION_RELATED,
    ...NOTES,
  ],
  figures: [
    { tab: 'overview', label: tk('Status') }, { tab: 'overview', label: tk('Rating') },
    { tab: 'identity', label: tk('Character') }, { tab: 'identity', label: tk('Comes from') }, { tab: 'identity', label: tk('Maker') },
    { tab: 'identity', label: tk('Line') }, { tab: 'identity', label: tk('Scale') }, { tab: 'identity', label: tk('Height (mm)') },
    { tab: 'identity', label: tk('Sculptor') }, { tab: 'identity', label: tk('Barcode (JAN / EAN)') }, { tab: 'identity', label: tk('Still in its box') },
    { tab: 'identity', label: tk('Description') },
    ...COLLECTION_PURCHASE('progress'),
    ...COLLECTION_RELATED,
    ...NOTES,
  ],
  board_games: [
    { tab: 'overview', label: tk('Status') }, { tab: 'overview', label: tk('Rating') },
    { tab: 'identity', label: tk('Designers') }, { tab: 'identity', label: tk('Publishers') }, { tab: 'identity', label: tk('Players') },
    { tab: 'identity', label: tk('Play time (min)') }, { tab: 'identity', label: tk('Minimum age') }, { tab: 'identity', label: tk('Weight (1–5)') },
    { tab: 'identity', label: tk('Year published') }, { tab: 'identity', label: tk('BoardGameGeek id') }, { tab: 'identity', label: tk('Categories') },
    { tab: 'identity', label: tk('Mechanics') }, { tab: 'identity', label: tk('Description') },
    { tab: 'progress', label: tk('Logged plays') },
    ...COLLECTION_PURCHASE('history'),
    ...COLLECTION_RELATED,
    ...NOTES,
  ],
  visual_novels: [
    { tab: 'overview', label: tk('Status') }, { tab: 'overview', label: tk('Development status') }, { tab: 'overview', label: tk('Your rating') },
    { tab: 'overview', label: tk('VNDB community rating (/10)') }, { tab: 'overview', label: tk('Completion date') }, { tab: 'overview', label: tk('Content flags') },
    { tab: 'identity', label: tk('Aliases (romaji / English / other)') }, { tab: 'identity', label: tk('Developers') }, { tab: 'identity', label: tk('Publishers (fallback / manual)') },
    { tab: 'identity', label: tk('Engine') }, { tab: 'identity', label: tk('Original language') }, { tab: 'identity', label: tk('Languages available') },
    { tab: 'identity', label: tk('Platforms') }, { tab: 'identity', label: tk('Description') }, { tab: 'identity', label: tk('Credits') }, { tab: 'identity', label: tk('Cast') },
    { tab: 'progress', label: tk('Release date') }, { tab: 'progress', label: tk('Release year (fallback)') }, { tab: 'progress', label: tk('Length') },
    { tab: 'progress', label: tk('Hours (community average)') }, { tab: 'progress', label: tk('Your play time') }, { tab: 'progress', label: tk('Started') },
    { tab: 'media', label: tk('Cover') },
    { tab: 'history', label: tk('Play history') },
    { tab: 'related', label: tk('VNDB id') }, { tab: 'related', label: tk('Related visual novels') }, { tab: 'related', label: tk('Recommendations') },
    { tab: 'related', label: tk('Routes / endings') },
    ...NOTES,
  ],
}

/** Labels hidden in a library, translated to the interface language. */
export function hiddenLabels(hidden: string[] | undefined): Set<string> {
  return new Set((hidden ?? []).map((k) => t(k)))
}
