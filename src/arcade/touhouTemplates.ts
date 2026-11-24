// Ready-made Touhou Project boards: every game's shot types, difficulty
// rows, chart colour and the cells that don't exist (Extra only for some
// columns). Layout and colours follow doopu/1ccTracker.

import type { ArcadeGame, ArcadeGrid } from '../types/arcade'
import { cellKey } from '../types/arcade'

interface Template {
  abbr: string
  title: string
  color: string
  rows: string[]
  /** [name, code] per column, left to right. */
  cols: [string, string][]
  section: '1cc' | 'extra'
  /** Whether an Easy row goes under Normal. */
  easy?: boolean
  /** Cells to leave out, given the finished rows and columns. */
  skip?: (col: string, row: string) => boolean
}

const X = 'Extra', L = 'Lunatic', H = 'Hard', N = 'Normal', E = 'Easy'
const XLHN = [X, L, H, N]

const ab = (who: [string, string][], shots: string[]): [string, string][] =>
  who.flatMap(([name, code]) => shots.map((s): [string, string] => [`${name} ${s}`, `${code}${s}`]))
const REIMU: [string, string] = ['Reimu', 'R']
const MARISA: [string, string] = ['Marisa', 'M']
const SAKUYA: [string, string] = ['Sakuya', 'S']
const SANAE: [string, string] = ['Sanae', 'SN']

const TEMPLATES: Template[] = [
  { abbr: 'HRtP', title: 'Highly Responsive to Prayers', color: '#d23cff', rows: [L, H, N], easy: true, section: '1cc',
    cols: [['Makai', 'MA'], ['Jigoku', 'J']] },
  { abbr: 'SoEW', title: 'Story of Eastern Wonderland', color: '#2033ff', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU], ['A', 'B', 'C']) },
  { abbr: 'PoDD', title: 'Phantasmagoria of Dim.Dream', color: '#ff5c5c', rows: [L, H, N], easy: true, section: '1cc',
    cols: [['Reimu', 'R'], ['Mima', 'MI'], ['Marisa', 'M'], ['Ellen', 'EL'], ['Kotohime', 'KH'], ['Kana', 'KA'], ['Rikako', 'RI'], ['Chiyuri', 'CH'], ['Yumemi', 'YM']] },
  { abbr: 'LLS', title: 'Lotus Land Story', color: '#49fa4c', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA], ['A', 'B']) },
  { abbr: 'MS', title: 'Mystic Square', color: '#c22480', rows: XLHN, easy: true, section: '1cc',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Mima', 'MI'], ['Yuuka', 'YK']] },
  { abbr: 'EoSD', title: 'the Embodiment of Scarlet Devil', color: '#ff3312', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA], ['A', 'B']) },
  { abbr: 'PCB', title: 'Perfect Cherry Blossom', color: '#ff7fbf', rows: ['Phantasm', ...XLHN], easy: true, section: '1cc',
    cols: ab([REIMU, MARISA, SAKUYA], ['A', 'B']) },
  { abbr: 'IN', title: 'Imperishable Night', color: '#c46500', section: '1cc',
    rows: [X, 'Lunatic B', 'Hard B', 'Normal B', 'Easy B', 'Lunatic A', 'Hard A', 'Normal A', 'Easy A'],
    cols: [['Border Team', 'BT'], ['Magic Team', 'MT'], ['Scarlet Team', 'ST'], ['Netherworld Team', 'NT'], ['Reimu', 'R'], ['Yukari', 'YU'], ['Marisa', 'M'], ['Alice', 'A'], ['Sakuya', 'S'], ['Remilia', 'RE'], ['Youmu', 'Y'], ['Yuyuko', 'YY']] },
  { abbr: 'PoFV', title: 'Phantasmagoria of Flower View', color: '#100f6b', rows: XLHN, easy: true, section: '1cc',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Sakuya', 'S'], ['Youmu', 'Y'], ['Reisen', 'RS'], ['Cirno', 'C'], ['Lyrica', 'L'], ['Mystia', 'MY'], ['Tewi', 'T'], ['Aya', 'AY'], ['Medicine', 'ME'], ['Yuuka', 'YK'], ['Komachi', 'K'], ['Eiki', 'E']] },
  { abbr: 'StB', title: 'Shoot the Bullet', color: '#632c00', rows: ['85', '66'], section: '1cc',
    cols: [['Aya', 'AY']] },
  { abbr: 'MoF', title: 'Mountain of Faith', color: '#ffa800', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA], ['A', 'B', 'C']) },
  { abbr: 'SA', title: 'Subterranean Animism', color: '#00c96d', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA], ['A', 'B', 'C']) },
  { abbr: 'UFO', title: 'Undefined Fantastic Object', color: '#7fbfff', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA, SANAE], ['A', 'B']) },
  { abbr: 'DS', title: 'Double Spoiler', color: '#0a2277', rows: ['108', '58'], section: '1cc',
    cols: [['Aya', 'AY'], ['Hatate', 'HA']] },
  { abbr: 'GFW', title: 'Great Fairy Wars', color: '#7ffdff', rows: [L, H, N], easy: true, section: '1cc',
    cols: [['A1', 'A1'], ['A2', 'A2'], ['B1', 'B1'], ['B2', 'B2'], ['C1', 'C1'], ['C2', 'C2'], ['Extra', 'EX']],
    skip: (c, r) => c === 'Extra' && r !== N },
  { abbr: 'TD', title: 'Ten Desires', color: '#ffbf7f', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA, SANAE, ['Youmu', 'Y']], ['1', '2']),
    skip: (c, r) => r === X && c.endsWith('2') },
  { abbr: 'DDC', title: 'Double Dealing Character', color: '#7b5f87', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA, SAKUYA], ['A', 'B']) },
  { abbr: 'ISC', title: 'Impossible Spell Card', color: '#632c00', rows: ['NI', 'C'], section: '1cc',
    cols: [['Seija', 'SJ']] },
  { abbr: 'LoLK', title: 'Legacy of Lunatic Kingdom', color: '#9f1529', rows: XLHN, easy: true, section: '1cc',
    cols: [REIMU, MARISA, SANAE, ['Reisen', 'RS'] as [string, string]].flatMap(([n, c]): [string, string][] => [[`${n} Pointdevice`, `${c}P`], [`${n} Legacy`, `${c}L`]]),
    skip: (c, r) => r === X && !c.endsWith('Legacy') },
  { abbr: 'HSiFS', title: 'Hidden Star in Four Seasons', color: '#ff7f27', rows: XLHN, easy: true, section: '1cc',
    cols: [REIMU, ['Cirno', 'C'], ['Aya', 'AY'], MARISA].flatMap(([n, c]): [string, string][] => [[`${n} Spring`, `${c}SP`], [`${n} Summer`, `${c}SM`], [`${n} Autumn`, `${c}F`], [`${n} Winter`, `${c}W`]]),
    skip: (c, r) => r === X && !c.endsWith('Spring') },
  { abbr: 'VD', title: 'Violet Detector', color: '#a349a4', rows: ['103', 'C'], section: '1cc',
    cols: [['Sumireko', 'SM']] },
  { abbr: 'WBaWC', title: 'Wily Beast and Weakest Creature', color: '#e0422c', rows: XLHN, easy: true, section: '1cc',
    cols: [REIMU, MARISA, ['Youmu', 'Y']].flatMap(([n, c]): [string, string][] => [[`${n} Wolf`, `${c}W`], [`${n} Otter`, `${c}O`], [`${n} Eagle`, `${c}E`]]) },
  { abbr: 'UM', title: 'Unconnected Marketeers', color: '#00c96d', rows: XLHN, easy: true, section: '1cc',
    cols: ab([REIMU, MARISA, SAKUYA, SANAE], ['1', '2']),
    skip: (c, r) => r === X && c.endsWith('2') },
  { abbr: '100BM', title: '100th Black Market', color: '#e87d00', rows: ['85', 'C'], section: '1cc',
    cols: [['Marisa', 'M']] },
  { abbr: 'UDoALG', title: 'Unfinished Dream of All Living Ghost', color: '#4a7c47', rows: [L, H, N], easy: true, section: '1cc',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Sanae', 'SN'], ['Ran', 'RA'], ['Aunn', 'A'], ['Nazrin', 'N'], ['Seiran', 'SR'], ['Rin', 'RI'], ['Tsukasa', 'TS'], ['Mamizou', 'MM'], ['Yachie', 'YC'], ['Saki', 'SK'], ['Yuuma', 'YT'], ['Suika', 'SU'], ['Biten', 'BS'], ['Enoko', 'EN'], ['Chiyari', 'CY'], ['Hisami', 'H'], ['Zanmu', 'Z']] },
  { abbr: 'IaMP', title: 'Immaterial and Missing Power', color: '#4e1656', rows: [L, H, N], easy: true, section: 'extra',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Sakuya', 'S'], ['Alice', 'A'], ['Patchouli', 'P'], ['Youmu', 'Y'], ['Remilia', 'RE'], ['Yuyuko', 'YY'], ['Yukari', 'YU'], ['Suika', 'SU']] },
  { abbr: 'SWR', title: 'Scarlet Weather Rhapsody', color: '#ff3312', rows: [L, H, N], easy: true, section: 'extra',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Sakuya', 'S'], ['Alice', 'A'], ['Patchouli', 'P'], ['Youmu', 'Y'], ['Remilia', 'RE'], ['Yuyuko', 'YY'], ['Yukari', 'YU'], ['Suika', 'SU'], ['Reisen', 'RS'], ['Aya', 'AY'], ['Komachi', 'K'], ['Iku', 'I'], ['Tenshi', 'TE']] },
  { abbr: 'Soku', title: 'Hisoutensoku', color: '#d2d2d2', rows: [L, H, N], easy: true, section: 'extra',
    cols: [['Sanae', 'SN'], ['Cirno', 'C'], ['Meiling', 'ML']] },
  { abbr: 'HM', title: 'Hopeless Masquerade', color: '#b3c194', rows: [L, H, N], easy: true, section: 'extra',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Ichirin', 'IC'], ['Byakuren', 'B'], ['Futo', 'F'], ['Miko', 'TO'], ['Nitori', 'N'], ['Koishi', 'KO'], ['Mamizou', 'MA'], ['Kokoro', 'KK']] },
  { abbr: 'ULiL', title: 'Urban Legend in Limbo', color: '#008894', rows: [L, H, N], easy: true, section: 'extra',
    cols: [['Reimu 1', 'R1'], ['Marisa', 'M'], ['Ichirin', 'IC'], ['Byakuren', 'B'], ['Futo', 'F'], ['Miko', 'TO'], ['Nitori', 'N'], ['Koishi', 'KO'], ['Mamizou', 'MA'], ['Kokoro', 'KK'], ['Mokou', 'MO'], ['Shinmyoumaru', 'SH'], ['Kasen', 'KA'], ['Sumireko', 'SM'], ['Reimu 2', 'R2']] },
  { abbr: 'AoCF', title: 'Antinomy of Common Flowers', color: '#c98fff', rows: [L, H, N], easy: true, section: 'extra',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['Nitori', 'N'], ['Mamizou', 'MA'], ['Miko', 'TO'], ['Futo', 'F'], ['Reisen', 'RS'], ['Sumireko', 'SM'], ['Tenshi', 'TE'], ['Yukari', 'YU'], ['Joon & Shion', 'J']] },
  { abbr: 'GI', title: 'Gouyoku Ibun', color: '#830505', rows: [H, N], section: 'extra',
    cols: [['Reimu', 'R'], ['Marisa', 'M'], ['KA', 'KA'], ['MU', 'MU'], ['J', 'J'], ['Flandre A', 'FLA'], ['Flandre B', 'FLB'], ['Flandre C', 'FLC'], ['YT', 'YT']] },
]

// Number in the series and first release (year-month), for sorting.
const RELEASES: Record<string, [string, string]> = {
  HRtP: ['1', '1997-08'], SoEW: ['2', '1997-08'], PoDD: ['3', '1997-08'], LLS: ['4', '1998-08'], MS: ['5', '1998-12'],
  EoSD: ['6', '2002-08'], PCB: ['7', '2003-08'], IaMP: ['7.5', '2004-12'], IN: ['8', '2004-08'], PoFV: ['9', '2005-08'],
  StB: ['9.5', '2005-12'], MoF: ['10', '2007-08'], SWR: ['10.5', '2008-05'], SA: ['11', '2008-08'], UFO: ['12', '2009-08'],
  Soku: ['12.3', '2009-08'], DS: ['12.5', '2010-03'], GFW: ['12.8', '2010-08'], TD: ['13', '2011-08'], HM: ['13.5', '2013-05'],
  DDC: ['14', '2013-08'], ISC: ['14.3', '2014-05'], ULiL: ['14.5', '2015-05'], LoLK: ['15', '2015-08'], AoCF: ['15.5', '2017-12'],
  HSiFS: ['16', '2017-08'], VD: ['16.5', '2018-05'], WBaWC: ['17', '2019-08'], GI: ['17.5', '2019-12'], UM: ['18', '2021-05'],
  '100BM': ['18.5', '2021-10'], UDoALG: ['19', '2023-08'],
}

export interface TouhouTemplate {
  abbr: string
  title: string
  section: '1cc' | 'extra'
}

export const TOUHOU_TEMPLATES: TouhouTemplate[] = TEMPLATES.map(({ abbr, title, section }) => ({ abbr, title, section }))

/** A new arcade game built from the template with this abbreviation. */
export function gameFromTemplate(abbr: string, createdAt: number): ArcadeGame | null {
  const tpl = TEMPLATES.find((x) => x.abbr === abbr)
  if (!tpl) return null
  const rows = tpl.easy ? [...tpl.rows, E] : tpl.rows
  const characters = tpl.cols.map(([name]) => name)
  const disabledCells: string[] = []
  if (tpl.skip) for (const c of characters) for (const r of rows) if (tpl.skip(c, r)) disabledCells.push(cellKey(c, r))
  const grid: ArcadeGrid = {
    characters,
    difficulties: rows,
    trackedFlags: ['1cc', 'no-miss', 'no-bomb', 'pacifist', 'no-vertical', 'no-focus', 'unique', 'extra-clear'],
    disabledCells: disabledCells.length ? disabledCells : undefined,
  }
  return {
    id: crypto.randomUUID(),
    title: `Touhou · ${tpl.title}`,
    abbreviation: tpl.abbr,
    franchise: 'Touhou Project',
    type: 'grid',
    color: tpl.color,
    number: RELEASES[tpl.abbr]?.[0],
    releaseDate: RELEASES[tpl.abbr]?.[1],
    createdAt,
    runs: [],
    grid,
    characterCodes: tpl.cols.map(([, code]) => code),
    section: tpl.section,
  }
}

/** Number and release month of a Touhou game added before templates carried them. */
export function touhouRelease(game: ArcadeGame): { number?: string; releaseDate?: string } {
  if (game.franchise !== 'Touhou Project' || !game.abbreviation) return {}
  const r = RELEASES[game.abbreviation]
  return r ? { number: r[0], releaseDate: r[1] } : {}
}
