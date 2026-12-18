import type { GachaInfoAttr, GachaInfoEntry, GachaMaterial, GachaModule, GachaUnitInfo, GachaUnitKind } from '../types/gacha'
import { loadMadCharacter } from './makeDrama'
import { loadNikke } from './nikke'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

async function fetchJson(url: string): Promise<Json> {
  const r = await window.ipcRenderer.invoke('gacha:fetch-json', url) as { ok: boolean; data?: unknown; error?: string }
  if (!r?.ok) throw new Error(r?.error ?? 'No answer')
  return obj(r.data)
}

export function cleanText(s: string): string {
  return s
    .replace(/\\n/g, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/\{LINK#[^}]*\}|\{\/LINK\}/g, '')
    .replace(/<@[^>]*>|<\$[^>]*>|<\/>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function fillHsr(text: string, params: unknown, level?: number): string {
  const list = Array.isArray(params) ? params.map((p) => [p]) : Object.entries(obj(params)).sort(([a], [b]) => Number(a) - Number(b)).map(([, v]) => arr(v))
  return text.replace(/#(\d+)\[(i|f\d)\](%?)/g, (_, n: string, fmt: string, pct: string) => {
    const values = list[Number(n) - 1] ?? []
    const raw = Number(values[level !== undefined && level < values.length ? level : values.length - 1])
    if (!Number.isFinite(raw)) return '?'
    const v = pct ? raw * 100 : raw
    return (fmt === 'i' ? String(Math.round(v)) : v.toFixed(Number(fmt.slice(1)))) + pct
  })
}

function fillArknights(text: string, board: unknown): string {
  const values = new Map(arr(board).map((b) => [str(obj(b).key).toLowerCase(), obj(b).valueStr ?? obj(b).value]))
  return text.replace(/\{(-?)([\w.@[\]]+)(?::([^}]*))?\}/g, (_, neg: string, key: string, fmt?: string) => {
    const raw = values.get(key.toLowerCase())
    if (raw === undefined) return key
    if (typeof raw === 'string') return raw
    let v = Number(raw) * (neg ? -1 : 1)
    if (fmt?.includes('%')) return `${Math.round(v * 100 * 10) / 10}%`
    v = Math.round(v * 100) / 100
    return String(v)
  })
}

const fillIndexed = (text: string, params: unknown) => text.replace(/\{(\d+)\}/g, (m, i: string) => str(arr(params)[Number(i)]) || m)

export const atRank = (text: string, level: number) =>
  text.replace(/-?\d+(?:\.\d+)?%?(?:\/-?\d+(?:\.\d+)?%?){4}/g,(m) => m.split('/')[level] ?? m)

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s_-])(\w)/g, (_, sep: string, c: string) => (sep === '_' ? ' ' : sep) + c.toUpperCase())

const releaseDate = (seconds: unknown): GachaInfoAttr[] => {
  const n = Number(seconds)
  return Number.isFinite(n) && n > 0 ? [{ kind: 'other', label: 'Release date', value: new Date(n * 1000).toISOString().slice(0, 10) }] : []
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const monthOf = (w: string) => MONTHS.findIndex((m) => w.length >= 3 && m.startsWith(w.toLowerCase())) + 1

export function birthdayOf(v: unknown): string | undefined {
  let m = 0
  let d = 0
  if (Array.isArray(v) && v.length >= 2) {
    m = Number(v[0]); d = Number(v[1])
  } else {
    const s = str(v)
    const md = /([A-Za-z]{3,})\.?\s+(\d{1,2})/.exec(s)
    const dm = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,})/.exec(s)
    if (md && monthOf(md[1])) { m = monthOf(md[1]); d = Number(md[2]) } else if (dm && monthOf(dm[2])) { m = monthOf(dm[2]); d = Number(dm[1]) }
  }
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return undefined
  return `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

class Tally {
  private m = new Map<string, GachaMaterial>()
  add(name: string, count: number, icon?: string) {
    if (!name || !(count > 0)) return
    const cur = this.m.get(name)
    if (cur) cur.count += count
    else this.m.set(name, { name, count, icon })
  }
  list(): GachaMaterial[] | undefined {
    return this.m.size ? [...this.m.values()] : undefined
  }
}

export function parseCosts(text: string, tally: Tally): void {
  for (const part of cleanWiki(text).split(/[,;](?!\d{3}\b)/)) {
    const m = /^\s*(.+?)\s*[x×]\s*([\d,]+)\s*$/i.exec(part)
    if (m) tally.add(m[1], Number(m[2].replace(/,/g, '')))
  }
}
export const tally = () => new Tally()

const lists = new Map<string, Promise<Json[]>>()
function cachedList(key: string, load: () => Promise<Json[]>): Promise<Json[]> {
  let p = lists.get(key)
  if (!p) {
    p = load()
    lists.set(key, p)
    p.catch(() => lists.delete(key))
  }
  return p
}
const sameName = (a: unknown, b: string) => str(a).trim().toLowerCase() === b.trim().toLowerCase()

const GI_ELEMENT: Record<string, string> = { Fire: 'Pyro', Water: 'Hydro', Wind: 'Anemo', Electric: 'Electro', Grass: 'Dendro', Ice: 'Cryo', Rock: 'Geo' }
const GI_WEAPON: Record<string, string> = { WEAPON_SWORD_ONE_HAND: 'Sword', WEAPON_CLAYMORE: 'Claymore', WEAPON_POLE: 'Polearm', WEAPON_BOW: 'Bow', WEAPON_CATALYST: 'Catalyst' }
const giIcon = (icon: unknown) => (str(icon) ? `https://gi.yatta.moe/assets/UI/${str(icon)}.png` : undefined)

function giMaterials(d: Json): GachaMaterial[] | undefined {
  const items = obj(d.items)
  const t = tally()
  for (const p of arr(obj(d.upgrade).promote).map(obj)) {
    for (const [id, n] of Object.entries(obj(p.costItems))) {
      const it = obj(items[id])
      t.add(str(it.name) || id, Number(n), giIcon(it.icon))
    }
    t.add(str(obj(items['202']).name) || 'Mora', Number(p.coinCost), giIcon(obj(items['202']).icon) ?? giIcon('UI_ItemIcon_202'))
  }
  return t.list()
}

async function genshin(name: string, sourceId?: string): Promise<GachaUnitInfo> {
  const list = await cachedList('gi', async () => Object.values(obj(obj((await fetchJson('https://gi.yatta.moe/api/v2/en/avatar')).data).items)).map(obj))
  const hit = list.find((c) => (sourceId ? str(c.id) === sourceId : sameName(c.name, name) || sameName(c.route, name)))
  if (!hit) throw new Error(`No character called "${name}"`)
  const id = str(hit.id)
  const d = obj((await fetchJson(`https://gi.yatta.moe/api/v2/en/avatar/${id}`)).data)
  const f = obj(d.fetter)
  let stories: Json = {}
  try { stories = obj(obj((await fetchJson(`https://gi.yatta.moe/api/v2/en/avatarFetter/${id}`)).data).story) } catch {}

  const talents = Object.entries(obj(d.talent)).sort(([a], [b]) => Number(a) - Number(b)).map(([, v]) => obj(v))
  let combat = 0
  const skills: GachaInfoEntry[] = talents.map((tl) => {
    const type = Number(tl.type)
    const kind = type === 1 ? 'Elemental Burst' : type === 2 ? 'Passive Talent' : (['Normal Attack', 'Elemental Skill'][combat++] ?? 'Skill')
    return { kind, name: str(tl.name), description: cleanText(str(tl.description)), icon: giIcon(tl.icon) }
  })
  const dupes = Object.entries(obj(d.constellation)).sort(([a], [b]) => Number(a) - Number(b)).map(([, v], i) => {
    const c = obj(v)
    return { level: i + 1, name: str(c.name), description: cleanText(str(c.description)), icon: giIcon(c.icon) }
  })
  const element = GI_ELEMENT[str(d.element)] ?? str(d.element)
  return {
    source: 'gi.yatta.moe', fetchedAt: Date.now(),
    birthday: birthdayOf(d.birthday),
    materials: giMaterials(d),
    intro: [str(f.title), cleanText(str(f.detail))].filter(Boolean).join(' — '),
    attributes: [
      { kind: 'element', label: 'Element', value: element },
      { kind: 'weapon', label: 'Weapon', value: GI_WEAPON[str(d.weaponType)] ?? titleCase(str(d.weaponType).replace(/^WEAPON_/, '')) },
      { kind: 'faction', label: 'Region', value: titleCase(str(d.region)) },
      ...(str(f.native) ? [{ kind: 'other' as const, label: 'Affiliation', value: str(f.native) }] : []),
      ...(str(f.constellation) ? [{ kind: 'other' as const, label: 'Constellation', value: str(f.constellation) }] : []),
      ...releaseDate(d.release),
    ],
    skills, dupes,
    lore: Object.values(stories).map(obj).map((s) => ({ title: str(s.title), text: cleanText(str(s.text)) })).filter((s) => s.text),
  }
}

const srIcon = (icon: unknown) => (str(icon) ? `https://sr.yatta.moe/hsr/assets/UI/skill/${str(icon)}.png` : undefined)
const trailblazer = (s: string) => s.replace(/\{NICKNAME\}/g, 'Trailblazer')

async function srMaterials(upgrade: unknown): Promise<GachaMaterial[] | undefined> {
  let items: Json = {}
  try {
    const list = await cachedList('sr-items', async () => [obj(obj((await fetchJson('https://sr.yatta.moe/api/v2/en/item')).data).items)])
    items = list[0] ?? {}
  } catch {}
  const t = tally()
  for (const lv of arr(upgrade).map(obj)) {
    for (const [id, n] of Object.entries(obj(lv.costItems))) {
      const it = obj(items[id])
      t.add(str(it.name) || (id === '2' ? 'Credit' : id), Number(n), `https://sr.yatta.moe/hsr/assets/UI/item/${str(it.icon) || id}.png`)
    }
  }
  return t.list()
}

async function starRail(name: string, id?: string): Promise<GachaUnitInfo> {
  const list = await cachedList('sr', async () => Object.values(obj(obj((await fetchJson('https://sr.yatta.moe/api/v2/en/avatar')).data).items)).map(obj))
  const hit = list.find((c) => (id ? str(c.id) === id : sameName(c.name, name) || sameName(c.route, name)))
  if (!hit) throw new Error(`No character called "${name}"`)
  const d = obj((await fetchJson(`https://sr.yatta.moe/api/v2/en/avatar/${str(hit.id)}`)).data)
  const types = obj(d.types)
  const seen = new Set<string>()
  const skills: GachaInfoEntry[] = []
  for (const point of Object.values(obj(obj(d.traces).mainSkills)).map(obj)) {
    for (const s of Object.values(obj(point.skillList)).map(obj)) {
      if (!str(s.name) || seen.has(str(s.name))) continue
      seen.add(str(s.name))
      skills.push({ kind: str(s.type), name: str(s.name), description: trailblazer(cleanText(fillHsr(str(s.description), s.params))), icon: srIcon(s.icon) })
    }
  }
  const dupes = Object.values(obj(d.eidolons)).map(obj).sort((a, b) => Number(a.rank) - Number(b.rank)).map((e) => ({
    level: Number(e.rank), name: str(e.name), description: trailblazer(cleanText(fillHsr(str(e.description), e.params))), icon: srIcon(e.icon),
  }))
  const f = obj(d.fetter)
  return {
    source: 'sr.yatta.moe', fetchedAt: Date.now(),
    materials: await srMaterials(d.upgrade),
    intro: trailblazer(cleanText(str(f.description))),
    attributes: [
      { kind: 'element', label: 'Type', value: str(obj(types.combatType).name) },
      { kind: 'class', label: 'Path', value: str(obj(types.pathType).name) },
      ...(str(f.faction) ? [{ kind: 'faction' as const, label: 'Faction', value: str(f.faction) }] : []),
      ...releaseDate(d.release),
    ],
    skills, dupes,
    lore: arr(obj(d.script).story).map(obj).map((s) => ({ title: str(s.title), text: trailblazer(cleanText(str(s.text))) })).filter((s) => s.text),
  }
}

const wwAsset = (path: unknown) => {
  const p = str(path)
  if (!p) return undefined
  return p.startsWith('http') ? p : `https://api-v2.encore.moe/resource/Data${p.endsWith('.webp') || p.endsWith('.png') ? p : `${p}.webp`}`
}

async function wwMaterials(breaches: unknown): Promise<GachaMaterial[] | undefined> {
  const counts = new Map<string, { n: number; icon?: string }>()
  for (const b of arr(breaches).map(obj)) {
    const icons = new Map(arr(b.Items).map(obj).map((x) => [str(x.Key), wwAsset(x.Icon)]))
    for (const c of arr(b.BreachConsume).map(obj)) {
      const id = str(c.Key)
      const cur = counts.get(id) ?? { n: 0, icon: icons.get(id) }
      cur.n += Number(c.Value) || 0
      counts.set(id, cur)
    }
  }
  const t = tally()
  const names = await Promise.all([...counts.keys()].map((id) => cachedList(`ww-item-${id}`, async () => [await fetchJson(`https://api.encore.moe/en/item/${id}`)])
    .then((l) => str(obj(l[0]).Name)).catch(() => (id === '2' ? 'Shell Credit' : id))))
  ;[...counts.entries()].forEach(([, v], i) => t.add(names[i], v.n, v.icon))
  return t.list()
}

async function wutheringWaves(name: string, id?: string): Promise<GachaUnitInfo> {
  const list = await cachedList('ww', async () => arr((await fetchJson('https://api.encore.moe/en/character')).roleList).map(obj))
  const hit = list.find((c) => (id ? str(c.Id) === id : sameName(c.Name, name)))
  if (!hit) throw new Error(`No resonator called "${name}"`)
  const d = await fetchJson(`https://api.encore.moe/en/character/${str(hit.Id)}`)
  const skills = arr(d.Skills).map(obj).filter((s) => str(s.SkillName)).map((s) => ({
    kind: str(s.SkillType), name: str(s.SkillName), description: cleanText(fillIndexed(str(s.SkillDescribe), s.SkillDetailNum)), icon: wwAsset(s.Icon),
  }))
  const dupes = arr(d.ResonantChain).map(obj).sort((a, b) => Number(a.GroupIndex) - Number(b.GroupIndex)).map((c) => ({
    level: Number(c.GroupIndex), name: str(c.NodeName), description: cleanText(fillIndexed(str(c.AttributesDescription), c.AttributesDescriptionParams)), icon: wwAsset(c.NodeIcon),
  }))
  const [materials, birthday] = await Promise.all([
    wwMaterials(d.Breaches),
    wikiPage('wutheringwaves.fandom.com', name).then((p) => birthdayOf(infobox(p.text).birthday)).catch(() => undefined),
  ])
  return {
    source: 'api.encore.moe', fetchedAt: Date.now(),
    birthday, materials,
    intro: cleanText(str(obj(d.Introduction).Content)),
    attributes: [
      { kind: 'element', label: 'Attribute', value: str(obj(hit.Element).Name) },
      { kind: 'weapon', label: 'Weapon', value: str(obj(hit.WeaponType).Name) },
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills, dupes,
    lore: arr(d.Stories).map(obj).map((s) => ({ title: str(s.Title), text: cleanText(str(s.Content)) })).filter((s) => s.text),
  }
}

const AK_CLASS: Record<string, string> = { PIONEER: 'Vanguard', WARRIOR: 'Guard', TANK: 'Defender', SNIPER: 'Sniper', CASTER: 'Caster', MEDIC: 'Medic', SUPPORT: 'Supporter', SPECIAL: 'Specialist' }
const akImg = (path: string) => `https://raw.githubusercontent.com/ArknightsAssets/ArknightsAssets2/cn/assets/dyn/arts/${path}`
export const infoOutdated = (preset: string | undefined, info: GachaUnitInfo) =>
  (preset === 'arknights' && (info.modules === undefined || JSON.stringify(info).includes('Aceship/Arknight-Images')))
  || (preset === 'endfield' && !!info.materials?.length && !info.materials.some((m) => m.icon))

const akPotential = (rank: number) => `https://arknights.wiki.gg/wiki/Special:FilePath/Potential_${rank}.png`

const AK_STAT: Record<string, string> = {
  max_hp: 'Max HP', atk: 'ATK', def: 'DEF', magic_resistance: 'RES', attack_speed: 'ASPD',
  cost: 'DP Cost', respawn_time: 'Redeploy time', block_cnt: 'Block',
}

const lastCandidate = (bundle: unknown) => { const c = arr(obj(bundle).candidates).map(obj); return c[c.length - 1] }

export function readArknightsModules(list: unknown): GachaModule[] {
  return arr(list).map(obj).map((m) => ({
    id: str(m.uniEquipId),
    name: str(m.uniEquipName),
    type: [str(m.typeName1), str(m.typeName2)].filter(Boolean).join('-'),
    icon: str(m.typeIcon) ? akImg(`ui/uniequiptype/${str(m.typeIcon)}.png`) : undefined,
    art: str(m.uniEquipIcon) ? akImg(`ui/uniequipimg/${str(m.uniEquipIcon)}.png`) : undefined,
    levels: arr(m.phases).map(obj).map((p) => ({
      level: Number(p.equipLevel) || 1,
      stats: arr(p.attributeBlackboard).map(obj).map((b) => {
        const v = Number(b.value)
        return { label: AK_STAT[str(b.key)] ?? titleCase(str(b.key).replace(/_/g, ' ')), value: v > 0 ? `+${v}` : String(v) }
      }),
      changes: arr(p.parts).map(obj).flatMap((part) => {
        const trait = lastCandidate(part.overrideTraitDataBundle)
        const talent = lastCandidate(part.addOrOverrideTalentDataBundle)
        const out: string[] = []
        const traitText = trait && (str(trait.additionalDescription) || str(trait.overrideDescripton))
        if (traitText) out.push(`Trait: ${cleanText(fillArknights(traitText, trait.blackboard))}`)
        const talentText = talent && (str(talent.upgradeDescription) || str(talent.description))
        if (talentText) out.push(`${str(talent.name) || 'Talent'}: ${cleanText(fillArknights(talentText, talent.blackboard))}`)
        return out
      }),
    })),
  })).filter((m) => m.id && m.levels.length)
}

async function arknights(name: string, id?: string): Promise<GachaUnitInfo> {
  const r = await window.ipcRenderer.invoke('arknights:operator', id ?? name) as { ok: boolean; data?: Json; error?: string }
  if (!r?.ok || !r.data) throw new Error(r?.error ?? 'No answer')
  const ch = obj(r.data.char)
  const skills: GachaInfoEntry[] = arr(r.data.skills).map(obj).map((s, i) => {
    const levels = arr(s.levels).map(obj)
    const top = levels[levels.length - 1] ?? {}
    return { kind: `Skill ${i + 1}`, name: str(top.name), description: cleanText(fillArknights(str(top.description), top.blackboard)), icon: akImg(`skills/skill_icon_${str(s.iconId) || str(s.skillId)}.png`) }
  })
  for (const tl of arr(ch.talents).map(obj)) {
    const cands = arr(tl.candidates).map(obj)
    const best = cands[cands.length - 1]
    if (best && str(best.name)) skills.push({ kind: 'Talent', name: str(best.name), description: cleanText(fillArknights(str(best.description), best.blackboard)) })
  }
  const dupes = arr(ch.potentialRanks).map(obj).map((p, i) => ({ level: i + 2, name: `Potential ${i + 2}`, description: cleanText(str(p.description)), icon: akPotential(i + 2) }))
  const lore = arr(obj(r.data.handbook).storyTextAudio).map(obj).map((s) => ({
    title: str(s.storyTitle), text: cleanText(arr(s.stories).map((x) => str(obj(x).storyText)).join('\n\n')),
  })).filter((s) => s.text)
  const born = /\[Date of Birth\]\s*([^\n]+)/i.exec(lore.map((l) => l.text).join('\n'))?.[1]
  return {
    source: 'Arknights game data', fetchedAt: Date.now(),
    birthday: born ? birthdayOf(born) : undefined,
    intro: [cleanText(str(ch.itemUsage)), cleanText(str(ch.itemDesc))].filter(Boolean).join('\n'),
    attributes: [
      { kind: 'class', label: 'Class', value: AK_CLASS[str(ch.profession)] ?? titleCase(str(ch.profession)) },
      { kind: 'class', label: 'Branch', value: str(r.data.branch) },
      { kind: 'faction', label: 'Faction', value: str(r.data.faction) },
      { kind: 'other', label: 'Position', value: titleCase(str(ch.position)) },
      { kind: 'other', label: 'Trait', value: cleanText(fillArknights(str(ch.description), [])) },
      { kind: 'other', label: 'Tags', value: arr(ch.tagList).map(str).join(', ') },
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills, dupes, lore,
    portrait: akImg(`charavatars/${str(r.data.id)}.png`),
    modules: readArknightsModules(r.data.modules),
  }
}

export function infobox(wikitext: string): Record<string, string> {
  const start = wikitext.search(/\{\{[^{}|]*infobox/i)
  if (start < 0) return {}
  let depth = 0
  let end = start
  for (let i = start; i < wikitext.length - 1; i++) {
    if (wikitext.startsWith('{{', i)) { depth++; i++ } else if (wikitext.startsWith('}}', i)) { depth--; i++; if (depth === 0) { end = i + 1; break } }
  }
  const body = wikitext.slice(start, end)
  const out: Record<string, string> = {}
  let key = ''
  for (const line of body.split('\n').slice(1)) {
    const m = /^\s*\|\s*([\w-]+)\s*=(.*)$/.exec(line)
    if (m) { key = m[1].toLowerCase(); out[key] = m[2] } else if (key) out[key] += '\n' + line
  }
  for (const k of Object.keys(out)) out[k] = cleanWiki(out[k])
  return out
}

export function cleanWiki(s: string): string {
  let out = s
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, '')
    .replace(/<gallery>[\s\S]*?<\/gallery>/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\/\/\S+\s([^\]]+)\]/g, '$1')
  for (let i = 0; i < 5 && /\{\{/.test(out); i++) {
    out = out.replace(/\{\{([^{}|]*)(?:\|([^{}|]*))?(?:\|[^{}]*)?\}\}/g, (_, _name: string, first?: string) => first ?? '')
  }
  return cleanText(out.replace(/'''?/g, '').replace(/\}\}$/, ''))
}

export function templates(wikitext: string, name: string): Record<string, string>[] {
  const out: Record<string, string>[] = []
  const lower = wikitext.toLowerCase()
  const open = '{{' + name.toLowerCase()
  let from = 0
  for (;;) {
    const start = lower.indexOf(open, from)
    if (start < 0) break
    from = start + open.length
    const rest = /^[^|\n}]*/.exec(wikitext.slice(from))?.[0] ?? ''
    if (rest.trim()) continue
    let depth = 0
    let link = 0
    let part = ''
    const parts: string[] = []
    let i = start
    for (; i < wikitext.length; i++) {
      const two = wikitext.slice(i, i + 2)
      if (two === '{{') { depth++; if (depth > 1) part += two; i++; continue }
      if (two === '}}') { depth--; if (depth === 0) break; part += two; i++; continue }
      if (two === '[[') { link++; part += two; i++; continue }
      if (two === ']]') { link--; part += two; i++; continue }
      if (wikitext[i] === '|' && depth === 1 && link === 0) { parts.push(part); part = ''; continue }
      if (depth >= 1) part += wikitext[i]
    }
    parts.push(part)
    const params: Record<string, string> = {}
    for (const p of parts.slice(1)) {
      const eq = p.indexOf('=')
      if (eq > 0) params[p.slice(0, eq).trim().toLowerCase()] = p.slice(eq + 1).trim()
    }
    out.push(params)
    from = i
  }
  return out
}

async function wikiPage(host: string, name: string): Promise<{ title: string; text: string; categories: string[] }> {
  const q = new URLSearchParams({ action: 'parse', page: name, prop: 'wikitext|categories', format: 'json', formatversion: '2', redirects: '1' })
  const d = await fetchJson(`https://${host}/api.php?${q}`)
  const p = obj(d.parse)
  if (!p.wikitext) throw new Error(str(obj(d.error).info) || `No wiki page for "${name}"`)
  return { title: str(p.title) || name, text: str(p.wikitext), categories: arr(p.categories).map((c) => str(obj(c).category).replace(/_/g, ' ')) }
}

const ZZZ_ATTRIBUTES = ['Physical', 'Fire', 'Ice', 'Electric', 'Ether']
const ZZZ_SPECIALTIES = ['Attack', 'Stun', 'Anomaly', 'Support', 'Defense', 'Rupture']

const ZZZ = 'zenless-zone-zero.fandom.com'

export async function fileUrls(host: string, files: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  const names = Array.from(new Set(files.filter(Boolean)))
  for (let i = 0; i < names.length; i += 40) {
    const q = new URLSearchParams({ action: 'query', titles: names.slice(i, i + 40).map((f) => `File:${f}`).join('|'), prop: 'imageinfo', iiprop: 'url', format: 'json', formatversion: '2' })
    try {
      const d = obj((await fetchJson(`https://${host}/api.php?${q}`)).query)
      for (const p of arr(d.pages).map(obj)) {
        const url = str(obj(arr(p.imageinfo)[0]).url)
        if (url) out.set(str(p.title).replace(/^File:/, ''), url)
      }
    } catch {}
  }
  return out
}

export function zzzSkillTable(html: string): (GachaInfoEntry & { file?: string })[] {
  const out: (GachaInfoEntry & { file?: string })[] = []
  const heads = [...html.matchAll(/class="block-header"[\s\S]*?title="([^"]+)">\[\[File:([^|\]]+)/g)].map((m) => ({ at: m.index ?? 0, file: m[2] }))
  const rows = /<tr><td>\[\[([^|\]]+)[^\]]*\]\]<\/td><td>\[\[([^\]|]+)[^\]]*\]\][\s\S]*?<td colspan="3"[^>]*>([\s\S]*?)(?=<div class="zzw-collapsible|<\/td>)/g
  for (const m of html.matchAll(rows)) {
    const at = m.index ?? 0
    const head = [...heads].reverse().find((h) => h.at < at)
    const description = cleanWiki(m[3]
      .replace(/<span class="zzw-icon[^"]*" title="([^"]+)">[\s\S]*?<\/span>/g, '$1')
      .replace(/\[\[File:[^\]]*\]\]/g, ''))
    out.push({ kind: m[2].trim(), name: m[1].trim(), description, file: head?.file })
  }
  return out
}

export const zzzClean = (s: string) => cleanWiki(s.replace(/\{\{color\|[a-z]+\|([^{}|]*)\}\}/gi, '$1'))

async function zenlessSkills(title: string): Promise<GachaInfoEntry[]> {
  const q = new URLSearchParams({ action: 'expandtemplates', text: `{{Skill Table|${title}}}`, prop: 'wikitext', format: 'json', formatversion: '2' })
  const html = str(obj((await fetchJson(`https://${ZZZ}/api.php?${q}`)).expandtemplates).wikitext)
  const skills = zzzSkillTable(html)
  const urls = await fileUrls(ZZZ, skills.map((s) => s.file ?? ''))
  return skills.map(({ file, ...s }) => ({ ...s, icon: file ? urls.get(file) : undefined }))
}

async function zenlessLore(title: string): Promise<{ title: string; text: string }[]> {
  const { text } = await wikiPage(ZZZ, `${title}/Lore`)
  const out: { title: string; text: string }[] = []
  for (const t of templates(text, 'Agent Intel')) {
    for (let i = 1; i < 12; i++) {
      const body = cleanWiki(t[`text${i}`] ?? '')
      if (body) out.push({ title: cleanWiki(t[`title${i}`] ?? '') || `Agent Intel ${i}`, text: body })
    }
  }
  return out
}

async function zenless(name: string): Promise<GachaUnitInfo> {
  const { title, text, categories } = await wikiPage(ZZZ, name)
  const [skills, lore] = await Promise.all([
    zenlessSkills(title).catch(() => [] as GachaInfoEntry[]),
    zenlessLore(title).catch(() => []),
  ])
  const box = infobox(text)
  const inCat = (words: string[]) => words.find((w) => categories.some((c) => c === `${w} Agents` || c.startsWith(`${w} `) && c.endsWith('Agents')))
  const quote = /\{\{Description\|([^}]*)\}\}/.exec(text)?.[1]
  return {
    source: 'zenless-zone-zero.fandom.com', fetchedAt: Date.now(),
    birthday: birthdayOf(box.birthday),
    intro: quote ? cleanWiki(quote) : '',
    attributes: [
      { kind: 'element', label: 'Attribute', value: inCat(ZZZ_ATTRIBUTES) ?? '' },
      { kind: 'class', label: 'Specialty', value: inCat(ZZZ_SPECIALTIES) ?? '' },
      { kind: 'faction', label: 'Faction', value: box.faction ?? '' },
      { kind: 'other', label: 'Species', value: box.species ?? '' },
      { kind: 'other', label: 'Signature W-Engine', value: box['w-engine'] ?? '' },
      { kind: 'other', label: 'Release date', value: box.releasedate ?? '' },
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills,
    dupes: templates(text, 'Mindscape').slice(0, 1).flatMap((m) => [1, 2, 3, 4, 5, 6]
      .filter((n) => m[`mindscapetitle${n}`])
      .map((n) => ({ level: n, name: cleanWiki(m[`mindscapetitle${n}`]), description: zzzClean(m[`mindscapeeffect${n}`] ?? '') }))),
    lore,
  }
}

const EF_SKILL = ['', 'Basic Attack', 'Battle Skill', 'Combo Skill', 'Ultimate']
const efIcon = (file: string) => (file.trim() ? `https://endfield.wiki.gg/images/${encodeURIComponent(file.trim().replace(/ /g, '_'))}.png` : undefined)

async function endfield(name: string): Promise<GachaUnitInfo> {
  const { text } = await wikiPage('endfield.wiki.gg', name)
  const box = infobox(text)
  const data = templates(text, 'Operator data')[0] ?? {}
  const costs = tally()
  for (const k of ['e1', 'e2', 'e3', 'e4']) if (data[k]) parseCosts(data[k], costs)
  const lore: { title: string; text: string }[] = []
  for (const prefix of ['exp', 'hb']) {
    for (let i = 1; i < 10; i++) {
      const body = box[`${prefix}${i}d`]
      if (body) lore.push({ title: box[`${prefix}${i}`] || `${prefix} ${i}`, text: body })
    }
  }
  const combat = templates(text, 'Combat skill')
  const talentList = templates(text, 'Operator talent')
  const materials = costs.list() ?? []
  const files = [...combat, ...talentList].map((c) => (c.icon ?? '').trim()).filter(Boolean).map((f) => `${f}.png`)
  const urls = await fileUrls('endfield.wiki.gg', [...files, ...materials.map((m) => `${m.name}.png`)])
  const icon = (file: string) => (file.trim() ? urls.get(`${file.trim()}.png`) ?? efIcon(file) : undefined)
  return {
    source: 'endfield.wiki.gg', fetchedAt: Date.now(),
    birthday: birthdayOf(box.birthdate),
    materials: materials.map((m) => ({ ...m, icon: urls.get(`${m.name}.png`) })),
    intro: box.quote ?? '',
    attributes: [
      { kind: 'class', label: 'Class', value: box.class ?? '' },
      { kind: 'element', label: 'Element', value: box.element ?? '' },
      { kind: 'weapon', label: 'Weapon', value: box.weapon ?? '' },
      { kind: 'faction', label: 'Faction', value: box.faction ?? '' },
      { kind: 'other', label: 'Main attribute', value: box.main ?? '' },
      { kind: 'other', label: 'Secondary attribute', value: box.sub ?? '' },
      { kind: 'other', label: 'Tags', value: box.tags ?? '' },
      { kind: 'other', label: 'Race', value: box.race ?? '' },
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills: [
      ...combat.map((c) => ({
        kind: EF_SKILL[Number(/\d/.exec(c.type ?? '')?.[0])] || 'Skill',
        name: cleanWiki(c.name ?? ''), description: cleanWiki(c.desc ?? ''), icon: icon(c.icon ?? ''),
      })),
      ...talentList.map((c) => {
        const last = [4, 3, 2, 1].find((n) => (c[`desc${n}`] ?? '').trim())
        return { kind: 'Talent', name: cleanWiki(c.name ?? ''), description: last ? cleanWiki(c[`desc${last}`]) : '', icon: icon(c.icon ?? '') }
      }),
    ].filter((x) => x.name),
    dupes: [1, 2, 3, 4, 5].filter((n) => data[`pot${n}`]).map((n) => ({
      level: n, name: cleanWiki(data[`pot${n}t`] ?? '') || `Potential ${n}`, description: cleanWiki(data[`pot${n}`]),
    })),
    lore,
  }
}

const GI_PROP: Record<string, string> = {
  FIGHT_PROP_CRITICAL_HURT: 'CRIT DMG', FIGHT_PROP_CRITICAL: 'CRIT Rate', FIGHT_PROP_ATTACK_PERCENT: 'ATK',
  FIGHT_PROP_HP_PERCENT: 'HP', FIGHT_PROP_DEFENSE_PERCENT: 'DEF', FIGHT_PROP_CHARGE_EFFICIENCY: 'Energy Recharge',
  FIGHT_PROP_ELEMENT_MASTERY: 'Elemental Mastery', FIGHT_PROP_PHYSICAL_ADD_HURT: 'Physical DMG Bonus',
}

const refinements = (name: string, texts: string[]) =>
  texts.map((d, i) => ({ level: i + 1, name, description: d })).filter((d) => d.description)

async function genshinWeapon(name: string, id?: string): Promise<GachaUnitInfo> {
  const list = await cachedList('gi-w', async () => Object.values(obj(obj((await fetchJson('https://gi.yatta.moe/api/v2/en/weapon')).data).items)).map(obj))
  const hit = list.find((c) => (id ? str(c.id) === id : sameName(c.name, name) || sameName(c.route, name)))
  if (!hit) throw new Error(`No weapon called "${name}"`)
  const d = obj((await fetchJson(`https://gi.yatta.moe/api/v2/en/weapon/${str(hit.id)}`)).data)
  const affix = obj(Object.values(obj(d.affix))[0])
  const levels = Object.entries(obj(affix.upgrade)).sort(([a], [b]) => Number(a) - Number(b)).map(([, v]) => cleanText(str(v)))
  let story = ''
  const storyId = str(arr(d.storyId)[0])
  if (storyId) {
    try { story = cleanText(str((await fetchJson(`https://gi.yatta.moe/api/v2/en/readable/Weapon${storyId}`)).data)) } catch {}
  }
  return {
    source: 'gi.yatta.moe', fetchedAt: Date.now(),
    intro: cleanText(str(d.description)),
    attributes: [
      { kind: 'class', label: 'Type', value: str(d.type) },
      { kind: 'other', label: 'Secondary stat', value: GI_PROP[str(d.specialProp)] ?? '' },
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills: str(affix.name) ? [{ kind: 'Passive', name: str(affix.name), description: levels[0] ?? '' }] : [],
    dupes: refinements(str(affix.name), levels),
    lore: story ? [{ title: 'Story', text: story }] : [],
    materials: giMaterials(d),
    portrait: giIcon(d.icon),
  }
}

async function starRailWeapon(name: string, id?: string): Promise<GachaUnitInfo> {
  const list = await cachedList('sr-w', async () => Object.values(obj(obj((await fetchJson('https://sr.yatta.moe/api/v2/en/equipment')).data).items)).map(obj))
  const hit = list.find((c) => (id ? str(c.id) === id : sameName(c.name, name) || sameName(c.route, name)))
  if (!hit) throw new Error(`No light cone called "${name}"`)
  const d = obj((await fetchJson(`https://sr.yatta.moe/api/v2/en/equipment/${str(hit.id)}`)).data)
  const sk = obj(d.skill)
  const levels = [0, 1, 2, 3, 4].map((i) => trailblazer(cleanText(fillHsr(str(sk.description), sk.params, i))))
  return {
    source: 'sr.yatta.moe', fetchedAt: Date.now(),
    attributes: [{ kind: 'class', label: 'Path', value: str(obj(obj(d.types).pathType).name) }].filter((a) => a.value) as GachaInfoAttr[],
    skills: str(sk.name) ? [{ kind: 'Passive', name: str(sk.name), description: levels[4] }] : [],
    dupes: refinements(str(sk.name), levels),
    materials: await srMaterials(d.upgrade),
    lore: str(d.description) ? [{ title: 'Story', text: trailblazer(cleanText(str(d.description))) }] : [],
    portrait: str(d.icon) ? `https://sr.yatta.moe/hsr/assets/UI/equipment/medium/${str(d.icon)}.png` : undefined,
  }
}

async function wutheringWavesWeapon(name: string, id?: string): Promise<GachaUnitInfo> {
  const list = await cachedList('ww-w', async () => arr((await fetchJson('https://api.encore.moe/en/weapon')).weapons).map(obj))
  const hit = list.find((c) => (id ? str(c.Id) === id : sameName(c.Name, name)))
  if (!hit) throw new Error(`No weapon called "${name}"`)
  const d = await fetchJson(`https://api.encore.moe/en/weapon/${str(hit.Id)}`)
  const desc = cleanText(str(d.Desc))
  const passive = str(d.ResonName)
  const levels = [0, 1, 2, 3, 4].map((i) => atRank(desc, i))
  return {
    source: 'api.encore.moe', fetchedAt: Date.now(),
    attributes: [{ kind: 'class', label: 'Type', value: str(hit.TypeName) }].filter((a) => a.value) as GachaInfoAttr[],
    skills: desc ? [{ kind: 'Passive', name: passive || str(hit.Name), description: desc }] : [],
    dupes: refinements(passive, levels),
    materials: await wwMaterials(d.Breaches),
    lore: str(d.BgDescription) ? [{ title: 'Story', text: cleanText(str(d.BgDescription)) }] : [],
    portrait: wwAsset(hit.Icon),
  }
}

async function zenlessWeapon(name: string): Promise<GachaUnitInfo> {
  const { text } = await wikiPage(ZZZ, name)
  const box = templates(text, 'W-Engine Infobox')[0]
  if (!box) throw new Error(`No W-Engine called "${name}"`)
  const levels = [1, 2, 3, 4, 5].map((u) => zzzClean((box.effect ?? '').replace(/\(var(\d+)\)/g, (m, n: string) => box[`eff_var${n}_u${u}`] ?? m)))
  const quotes = [...text.matchAll(/\{\{Description\|([\s\S]*?)\}\}/g)].map((m) => cleanWiki(m[1]))
  const image = box.image?.trim()
  const urls = image ? await fileUrls(ZZZ, [image]) : new Map<string, string>()
  return {
    source: ZZZ, fetchedAt: Date.now(),
    intro: quotes[0] ?? '',
    attributes: [
      { kind: 'other', label: 'Advanced stat', value: cleanWiki(box.adv_stat_name ?? '') },
      { kind: 'other', label: 'Release date', value: cleanWiki(box.releasedate ?? '') },
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills: box.effect_name ? [{ kind: 'Passive', name: cleanWiki(box.effect_name), description: levels[0] }] : [],
    dupes: refinements(cleanWiki(box.effect_name ?? ''), box.effect ? levels : []),
    lore: quotes[1] ? [{ title: 'Story', text: quotes[1] }] : [],
    portrait: image ? urls.get(image) : undefined,
  }
}

async function endfieldWeapon(name: string): Promise<GachaUnitInfo> {
  const { text } = await wikiPage('endfield.wiki.gg', name)
  const box = infobox(text)
  if (!box.type && !box.rarity) throw new Error(`No weapon called "${name}"`)
  const data = templates(text, 'Weapon data')[0] ?? {}
  const skill = /\{\{Weapon skill\|([^}]*)\}\}/.exec(text)?.[1].split('|').map((x) => x.trim()) ?? []
  const desc = /\{\{Item description\|([^|}]*)\|([^}]*)\}\}/.exec(text)
  const quote = /\{\{Quote\|([\s\S]*?)\}\}/.exec(text)?.[1]
  const icon = /([^\n;:]+ icon\.png)/.exec(box.images ?? '')?.[1]?.trim()
  return {
    source: 'endfield.wiki.gg', fetchedAt: Date.now(),
    intro: desc ? cleanWiki(desc[2]) : '',
    attributes: [
      { kind: 'class', label: 'Type', value: box.type ?? '' },
      ...skill.slice(1, -1).map((s) => ({ kind: 'other' as const, label: 'Stat', value: s })),
    ].filter((a) => a.value) as GachaInfoAttr[],
    skills: [
      ...(skill.length > 1 ? [{ kind: 'Passive', name: skill[skill.length - 1], description: '' }] : []),
      ...(data.pot ? [{ kind: 'Potential', name: 'Potential', description: cleanWiki(data.pot) }] : []),
    ],
    dupes: [],
    lore: quote ? [{ title: 'Story', text: cleanWiki(quote) }] : [],
    portrait: icon ? `https://endfield.wiki.gg/images/${encodeURIComponent(icon.replace(/ /g, '_'))}` : undefined,
  }
}

type Loader = (name: string, id?: string) => Promise<GachaUnitInfo>
const SOURCES: Record<GachaUnitKind, Record<string, Loader>> = {
  character: {
    genshin, hsr: starRail, wuwa: wutheringWaves, arknights, zzz: zenless, endfield,
    nikke: (name) => loadNikke(name),
    makedrama: (name, id) => loadMadCharacter(name, id),
  },
  weapon: { genshin: genshinWeapon, hsr: starRailWeapon, wuwa: wutheringWavesWeapon, zzz: zenlessWeapon, endfield: endfieldWeapon },
  bangboo: {},
}

export const hasUnitInfo = (preset: string | undefined, kind: GachaUnitKind = 'character') => !!preset && preset in SOURCES[kind]

export async function loadUnitInfo(preset: string | undefined, name: string, kind: GachaUnitKind = 'character', id?: string): Promise<GachaUnitInfo> {
  const load = SOURCES[kind][preset ?? '']
  if (!load) throw new Error('This game has no data source yet')
  if (preset === 'zzz' || preset === 'endfield' || preset === 'nikke') return load(id ?? name)
  return load(name, id)
}
