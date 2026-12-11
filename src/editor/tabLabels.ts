// Names of the item editor's tabs per library. The tabs are the same
// everywhere, but what they hold isn't: "Progress" is the song list in
// Music and the episode list in Anime, so each library names them after
// what's inside. Labels are translation keys (tk), translated when shown.

import { tk } from '../i18n'
import type { CategoryId } from '../types/items'

export type EditorTab = 'overview' | 'identity' | 'progress' | 'media' | 'history' | 'related' | 'notes'

const DEFAULT_LABELS: Record<EditorTab, string> = {
  overview: tk('Overview'),
  identity: tk('Details'),
  progress: tk('Progress'),
  media: tk('Media'),
  history: tk('History'),
  related: tk('Related'),
  notes: tk('Review & notes'),
}

const PUBLICATION: Partial<Record<EditorTab, string>> = {
  identity: tk('Publication'),
  progress: tk('Chapters'),
  media: tk('Covers'),
  history: tk('Rereads'),
}

const BY_LIBRARY: Partial<Record<CategoryId, Partial<Record<EditorTab, string>>>> = {
  videojuegos: { progress: tk('Play & achievements'), media: tk('Images'), history: tk('Playthroughs'), related: tk('DLC & related') },
  musica: { identity: tk('Album'), progress: tk('Songs'), media: tk('Artwork'), history: tk('Listens') },
  peliculas: { identity: tk('Cast & crew'), progress: tk('Viewing'), history: tk('Rewatches') },
  series: { identity: tk('Cast & crew'), progress: tk('Seasons & episodes'), history: tk('Rewatches') },
  anime: { progress: tk('Episodes'), history: tk('Rewatches') },
  donghua: { progress: tk('Episodes'), history: tk('Rewatches') },
  libros: { identity: tk('Book'), progress: tk('Reading progress'), history: tk('Rereads') },
  manga: PUBLICATION,
  manhwa: PUBLICATION,
  manhua: PUBLICATION,
  comics_west: PUBLICATION,
  light_novels: PUBLICATION,
  visual_novels: { progress: tk('Release & length'), media: tk('Gallery'), history: tk('Replays') },
  tcg_cards: { identity: tk('Trading card'), progress: tk('Your copies'), media: tk('Images') },
  figures: { identity: tk('Figure'), progress: tk('Purchase'), media: tk('Images') },
  board_games: { identity: tk('Game'), progress: tk('Logged plays'), media: tk('Images'), history: tk('Purchase') },
}

/** The label of `tab` in `library`'s editor (a translation key). */
export function editorTabLabel(library: CategoryId, tab: EditorTab): string {
  return BY_LIBRARY[library]?.[tab] ?? DEFAULT_LABELS[tab]
}
