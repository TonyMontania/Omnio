import { t } from '../i18n'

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
  disabledCells?: string[]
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
  logo?: string
  cover?: string
  bannerImage?: string
  color?: string
  number?: string
  releaseDate?: string
  createdAt: number
  runs: Run[]
  grid?: ArcadeGrid
  abbreviation?: string
  characterCodes?: string[]
  franchise?: string
  section?: '1cc' | 'extra'
}
