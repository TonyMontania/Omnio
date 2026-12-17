import type { AnimeCategoryId, MangaCategoryId, CategoryId } from './types/items'
import { compareText, onLanguageChange, t } from './i18n'

export interface Category {
  id: CategoryId
  label: string
  singular: string
}

function category<I extends CategoryId>(id: I, label: string, singular: string): Category & { id: I } {
  return {
    id,
    get label() { return t(label) },
    get singular() { return t(singular) },
  }
}

export const CATEGORIES = [
  category('anime',         'Anime',          'anime'),
  category('libros',        'Books',          'book'),
  category('donghua',       'Donghua',        'donghua'),
  category('videojuegos',   'Games',          'game'),
  category('manga',         'Manga',          'manga'),
  category('manhua',        'Manhua',         'manhua'),
  category('manhwa',        'Manhwa',         'manhwa'),
  category('peliculas',     'Movies',         'movie'),
  category('musica',        'Music',          'music'),
  category('series',        'Series',         'series'),
  category('visual_novels', 'Visual Novels',  'visual novel'),
  category('comics_west',   'Western Comics', 'comic'),
  category('light_novels',  'Light Novels',   'light novel'),
  category('board_games',   'Board Games',    'board game'),
  category('figures',       'Figures',        'figure'),
  category('tcg_cards',     'Trading Cards',  'card'),
] as const

function sortCategories(): void {
  (CATEGORIES as unknown as Category[]).sort((x, y) => compareText(x.label, y.label))
}
sortCategories()
onLanguageChange(sortCategories)

export const CATEGORY_ID_LIST: readonly CategoryId[] = CATEGORIES.map((c) => c.id)

export const COMIC_CATEGORY_IDS = ['manga', 'manhwa', 'manhua', 'comics_west', 'light_novels'] as const satisfies readonly MangaCategoryId[]
export const COMIC_GROUP_LABEL = 'Comics & Manga'

export const ANIME_CATEGORY_IDS = ['anime', 'donghua'] as const satisfies readonly AnimeCategoryId[]
export const ANIME_GROUP_LABEL = 'Anime & Donghua'

export function isCategoryId(id: string): id is CategoryId {
  return (CATEGORY_ID_LIST as readonly string[]).includes(id)
}

export function isAnimeLikeCategory(id: string): id is AnimeCategoryId {
  return (ANIME_CATEGORY_IDS as readonly string[]).includes(id)
}

export function isMangaLikeCategory(id: string): id is MangaCategoryId {
  return (COMIC_CATEGORY_IDS as readonly string[]).includes(id)
}

export function assertNever(x: never, context = 'unhandled variant'): never {
  throw new Error(`${context}: ${JSON.stringify(x)}`)
}
