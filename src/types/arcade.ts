
import { t } from '../i18n'// Arcade / score-tracker data model. Users pick one of two `type`s
// when they create a game:
//
//   - 'grid'  → doopu-style character × difficulty tracker. User
//     defines the axes themselves.
//   - 'score' → simple high-score log with flags. No grid, no axes.
//
// Both types share the same Run history; the type just gates which
// UI panels render for the game.

export type RunFlag = '1cc' | 'no-miss' | 'no-bomb' | 'pacifist' | 'all-clear' | 'extra-clear' | 'no-vertical' | 'no-focus' | 'unique'

export const RUN_FLAG_OPTIONS: { value: RunFlag; label: string; short: string }[] = [
  { value: '1cc',         label: t('1 credit clear'), short: '1cc'   },
  { value: 'no-miss',     label: t('No miss (zero deaths)'), short: t('NM')    },
  { value: 'no-bomb',     label: t('No bomb'),        short: t('NB')    },
  { value: 'pacifist',    label: t('Pacifist'),       short: t('PACI')  },
  { value: 'all-clear',   label: t('All clear bonus'),short: t('ALL')   },
  { value: 'extra-clear', label: t('Extra stage cleared'), short: t('EX') },
  { value: 'no-vertical', label: t('No vertical movement'), short: t('NV') },
  { value: 'no-focus',    label: t('No focus'),       short: t('NF') },
  { value: 'unique',      label: t('Game-specific limitation'), short: t('U') },
]

export interface Run {
  id: string
  date: string
  character?: string
  difficulty?: string
  score?: number
  credits?: number
  startLives?: number
  misses?: number
  bombs?: number
  flags: RunFlag[]
  notes?: string
  videoUrl?: string
  replayFile?: string
}

export interface ArcadeGrid {
  characters: string[]
  difficulties: string[]
  trackedFlags: RunFlag[]
  // "character||difficulty" pairs the game doesn't have (Extra only on
  // some shot types, say). Drawn as gaps in the grid.
  disabledCells?: string[]
  // Per-cell colours the user picked, keyed like disabledCells.
  cellStyles?: Record<string, CellStyle>
}

export interface CellStyle {
  fill?: string
  text?: string
}

export const cellKey = (character: string, difficulty: string) => `${character}||${difficulty}`

export type ArcadeGameType = 'grid' | 'score'

export interface ArcadeGame {
  id: string
  title: string
  type: ArcadeGameType
  logo?: string                         // saved image path, or an inline data URL from older versions
  cover?: string                        // box art, shown on the Arcade cards
  bannerImage?: string                  // wide artwork across the top of the game page
  color?: string                        // fill of cleared cells; the theme accent when unset
  number?: string                       // number in its series ("6", "12.5"), for sorting
  releaseDate?: string                  // YYYY, YYYY-MM or YYYY-MM-DD, for sorting
  createdAt: number
  runs: Run[]
  // Grid tracker specifics. Only meaningful when type === 'grid'.
  grid?: ArcadeGrid
  // Short abbreviation shown as the mini-grid header on the chart page
  // (Touhou "PCB", "EoSD"). Falls back to first letters of title.
  abbreviation?: string
  // Short 1–3-letter code per character for the column-footer strip
  // under the mini-grid. Same length as `grid.characters` when set.
  characterCodes?: string[]
  // Free-text franchise / series label. Used for section grouping.
  franchise?: string
  // Chart section on the main page. `'extra'` puts the game under a
  // separate "EXTRA" header (fighting games, side entries).
  section?: '1cc' | 'extra'
}
