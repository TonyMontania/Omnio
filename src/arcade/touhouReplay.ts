// Touhou replays (.rpy): the game, character, difficulty, score, date and
// whether it was a clear, read from the replay's info block. From Mountain
// of Faith on the block is plain text; Imperishable Night and Phantasmagoria
// of Flower View use an older layout; Embodiment of Scarlet Devil keeps it
// behind a simple cipher. Read-only, nothing is sent anywhere.

export interface ReplayInfo {
  /** Game abbreviation, as on the Touhou boards (MoF, LoLK…). */
  game?: string
  player?: string
  /** YYYY-MM-DD */
  date?: string
  character?: string
  difficulty?: string
  stage?: string
  cleared: boolean
  score?: number
  misses?: number
  bombs?: number
}

export class ReplayError extends Error {}

const MAGIC: Record<string, string> = {
  T6RP: 'EoSD', T7RP: 'PCB', T8RP: 'IN', T9RP: 'PoFV', t95r: 'StB', t10r: 'MoF', t11r: 'SA', t12r: 'UFO',
  t125: 'DS', '128r': 'GFW', t13r: 'TD', t143: 'ISC', t15r: 'LoLK', t16r: 'HSiFS', t156: 'VD', t17r: 'WBaWC',
  t18r: 'UM', t185: '100BM', t19r: 'UDoALG', t20r: 'FW',
}

/** Japanese titles in the info block's first line, for files that share a magic. */
const TITLES: [string, string][] = [['輝針城', 'DDC'], ['神霊廟', 'TD']]

/** Spell-card and photo games: their info block is encrypted and has no clear to log. */
const UNSUPPORTED = new Set(['PCB', 'StB', 'DS', 'ISC', 'VD', '100BM'])

const JP_NAMES: Record<string, string> = {
  霊夢: 'Reimu', 魔理沙: 'Marisa', 咲夜: 'Sakuya', 妖夢: 'Youmu', 紫: 'Yukari', アリス: 'Alice', レミリア: 'Remilia', 幽々子: 'Yuyuko',
  鈴仙: 'Reisen', チルノ: 'Cirno', リリカ: 'Lyrica', ミスティア: 'Mystia', てゐ: 'Tewi', 文: 'Aya', メディスン: 'Medicine',
  幽香: 'Yuuka', 小町: 'Komachi', 映姫: 'Eiki',
}
const TEAMS: Record<string, string> = { 'Reimu Yukari': 'Border Team', 'Marisa Alice': 'Magic Team', 'Sakuya Remilia': 'Scarlet Team', 'Youmu Yuyuko': 'Netherworld Team' }

function englishName(raw: string): string {
  const parts = raw.split(/[＆&]/).map((p) => p.trim()).filter(Boolean).map((p) => JP_NAMES[p] ?? p)
  if (parts.length === 2) return TEAMS[parts.join(' ')] ?? parts.join(' & ')
  return parts[0] ?? raw.trim()
}

/** "22/08/15 07:08", "2018/05/25 21:47:26", "19/09/20" → YYYY-MM-DD (year first). */
function ymd(raw?: string): string | undefined {
  const m = /^(\d{2}|\d{4})\/(\d{2})\/(\d{2})/.exec(raw?.trim() ?? '')
  if (!m) return undefined
  const year = m[1].length === 2 ? `20${m[1]}` : m[1]
  return `${year}-${m[2]}-${m[3]}`
}

const num = (s?: string) => {
  const n = Number((s ?? '').replace(/[^\d]/g, ''))
  return (s ?? '').trim() !== '' && Number.isFinite(n) ? n : undefined
}

const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0

function userBlock(b: Uint8Array, at: number): string | undefined {
  if (at + 12 > b.length || String.fromCharCode(...b.slice(at, at + 4)) !== 'USER') return undefined
  const len = u32(b, at + 4)
  return new TextDecoder('shift_jis').decode(b.slice(at + 12, Math.min(b.length, at + len))).replace(/\0+/g, '')
}

/** EoSD: the header after byte 15 is shifted by a running key. */
function readEosd(b: Uint8Array): ReplayInfo {
  const d = b.slice(15, 15 + 40)
  let key = b[14]
  for (let i = 0; i < d.length; i++) { d[i] = (d[i] - key) & 255; key = (key + 7) & 255 }
  const text = (from: number, len: number) => new TextDecoder('shift_jis').decode(d.slice(from, from + len)).split('\0')[0].trim()
  const shots = ['ReimuA', 'ReimuB', 'MarisaA', 'MarisaB']
  const ranks = ['Easy', 'Normal', 'Hard', 'Lunatic', 'Extra']
  const date = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(text(1, 9))
  return {
    game: 'EoSD',
    character: shots[b[6]],
    difficulty: ranks[b[7]],
    date: date ? `20${date[3]}-${date[1]}-${date[2]}` : undefined,
    player: text(10, 9) || undefined,
    score: u32(d, 21),
    // EoSD has no stage line; a replay can't be saved after a continue.
    cleared: false,
  }
}

/** IN: tab-separated, always in the same order. */
function readIn(text: string): ReplayInfo {
  const v = text.split(/\r?\n/).map((l) => l.split('\t').filter(Boolean).slice(1).join(' ').trim())
  const stage = v[5]
  return {
    game: 'IN', player: v[0] || undefined, date: ymd(v[1]), character: v[2] ? englishName(v[2]) : undefined,
    score: num(v[3]), difficulty: v[4] || undefined, stage, cleared: /clear/i.test(stage ?? '') || stage === 'クリア',
    misses: num(v[6]), bombs: num(v[7]),
  }
}

/** "Key value" lines (MoF on) or "キー\tvalue" (PoFV). */
function fields(text: string, titled: boolean): Map<string, string> {
  const out = new Map<string, string>()
  for (const line of text.split(/\r?\n/).slice(titled ? 1 : 0)) {
    const m = /^([^\t ]+(?: [A-Z][a-z]+)?)[\t ]+(.*)$/.exec(line.trim())
    if (m) out.set(m[1].toLowerCase(), m[2].trim())
    if (/clear$/i.test(line.trim())) out.set('stage', line.trim())
  }
  return out
}

export function readReplay(bytes: ArrayBuffer | Uint8Array): ReplayInfo {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  const magic = String.fromCharCode(...b.slice(0, 4))
  let game = MAGIC[magic]
  if (!game) throw new ReplayError('not-a-replay')
  if (UNSUPPORTED.has(game)) throw new ReplayError(`unsupported:${game}`)
  if (game === 'EoSD') return readEosd(b)

  const text = userBlock(b, u32(b, 12))
  if (!text) throw new ReplayError('no-info')
  if (game === 'IN') return readIn(text)

  const firstLine = text.split(/\r?\n/)[0] ?? ''
  game = TITLES.find(([jp]) => firstLine.includes(jp))?.[1] ?? game
  const f = fields(text, game !== 'PoFV')
  const get = (...keys: string[]) => keys.map((k) => f.get(k.toLowerCase())).find((v) => v != null && v !== '')
  const stage = get('Stage', '最終ステージ')
  const rawChara = get('Chara', 'Route', '使用キャラ')
  // From MoF on the info block shows the score without its last digit (always 0).
  const score = num(get('Score', 'スコア'))
  return {
    game,
    player: get('Name', 'プレイヤー名'),
    date: ymd(get('Date', 'プレイ時刻')),
    character: rawChara ? (game === 'GFW' ? rawChara.replace(/^Route/i, '').replace('-', '') : englishName(rawChara)) : undefined,
    difficulty: get('Rank', '難易度'),
    stage,
    cleared: /clear/i.test(stage ?? ''),
    score: score != null && game !== 'PoFV' ? score * 10 : undefined,
  }
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** The grid column for a replay's character ("MarisaO" → "Marisa Otter"), when only one fits. */
export function matchColumn(value: string | undefined, columns: string[]): string | undefined {
  if (!value) return undefined
  const v = norm(value)
  const exact = columns.find((c) => norm(c) === v)
  if (exact) return exact
  // Name plus the first letter of the shot: "MarisaO" ↔ "Marisa Otter".
  const m = /^([A-Za-z]+?)([A-Z0-9][a-z0-9]*)?$/.exec(value.replace(/\s+/g, ''))
  if (m?.[2]) {
    const hits = columns.filter((c) => {
      const [name, shot] = c.split(/\s+/)
      return norm(name) === norm(m[1]) && !!shot && norm(shot).startsWith(norm(m[2]))
    })
    if (hits.length === 1) return hits[0]
  }
  const prefix = columns.filter((c) => norm(c).startsWith(v))
  return prefix.length === 1 ? prefix[0] : undefined
}

/** The grid row for a replay's difficulty ("Lunatic" → "Lunatic" or the only "Lunatic …"). */
export function matchRow(value: string | undefined, rows: string[]): string | undefined {
  return matchColumn(value, rows)
}
