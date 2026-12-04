// Animated models of NIKKE and Arknights characters, from the fan
// projects that keep the games' Spine files on GitHub:
// - NIKKE: nikke-db, one folder a Nikke and skin ("c010" Rapi, "c010_02"
//   her White Promise skin), named in its list as the game names them.
//   Only the standing model: the aim and cover poses are for battle.
// - Arknights: Ark-Models, each operator's chibi (base and skins) and
//   the dynamic illustrations some skins have; skin names come from the
//   game's English skin table.

import type { GalleryItem, GallerySection } from './gallery'

type Json = Record<string, unknown>
const obj = (v: unknown): Json => (v && typeof v === 'object' ? (v as Json) : {})
const str = (v: unknown): string => (typeof v === 'string' ? v : '')

async function getJson(url: string): Promise<unknown> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${r.status}`)
  return r.json()
}

// -- NIKKE ------------------------------------------------------------------

const NIKKE_LIST = 'https://cdn.jsdelivr.net/gh/Nikke-db/nikke-db-vue@main/src/utils/json/l2d.json'
// The site itself: the repository is too big for the CDN.
const NIKKE_FILES = 'https://nikke-db.github.io/l2d'

export interface NikkeModel { name: string; id: string }

const model = (key: string, skel: string, atlas: string, caption: string): GalleryItem =>
  ({ url: '', caption, spine: { key, versions: [{ store: '', base: skel.slice(0, skel.lastIndexOf('/')), skel, atlas }], background: false } })

/**
 * A Nikke's models: her own ("c010") and each of her skins ("c010_02"),
 * captioned with the skin's name ("White Promise"). Versions of a Nikke
 * with a name of their own ("Rapi: Red Hood") are Nikkes of their own.
 */
export function readNikkeModels(list: NikkeModel[], name: string): GalleryItem[] {
  const key = name.trim().toLowerCase()
  const named = list.filter((m) => m.name.trim().toLowerCase() === key).sort((a, b) => a.id.localeCompare(b.id))
  // Story-only copies have longer ids ("c9021"); the playable one comes first.
  const base = named.find((m) => /^c\d{3}$/.test(m.id)) ?? named[0]
  if (!base) return []
  const files = (id: string) => `${NIKKE_FILES}/${id}/${id}_00`
  const skins = list.filter((m) => m.id.startsWith(`${base.id}_`))
  return [base, ...skins].map((m) => model(
    m.id, `${files(m.id)}.skel`, `${files(m.id)}.atlas`,
    m === base ? 'Default' : capital(m.name.slice(base.name.length).replace(/^[\s_:]+/, '').trim()) || m.name,
  ))
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

let nikkeList: Promise<NikkeModel[]> | null = null

export async function loadNikkeModels(name: string): Promise<GalleryItem[]> {
  if (!nikkeList) {
    nikkeList = getJson(NIKKE_LIST).then((d) => (Array.isArray(d) ? d : []).map(obj).map((m) => ({ name: str(m.name), id: str(m.id) })))
    nikkeList.catch(() => { nikkeList = null })
  }
  return readNikkeModels(await nikkeList, name)
}

// -- Arknights --------------------------------------------------------------

const ARK_MODELS = 'https://raw.githubusercontent.com/isHarryh/Ark-Models/main'
const ARK_SKINS = 'https://raw.githubusercontent.com/Kengxxiao/ArknightsGameData_YoStar/main/en_US/gamedata/excel/skin_table.json'

const CODE = /^(\d+_[a-z0-9]+)(?:_|$)/i

/**
 * An operator's dynamic illustrations and chibis (base first, then skins),
 * found by English name. Amiya's other forms share her name, so a plain
 * "Amiya" is the one with a default outfit, and "Amiya (Guard)" has every
 * form's. `skinName` names a skin by its id ("char_002_amiya@winter#1"),
 * in English where the game's table has it.
 */
export function readArkModels(data: Json, name: string, skinName: (skinId: string) => string | undefined = () => undefined): GallerySection[] {
  const dirs = obj(data.storageDirectory)
  const all = Object.entries(obj(data.data)).map(([key, v]): Json & { key: string } => ({ ...obj(v), key }))
  const ops = all.filter((m) => m.type === 'Operator')
  const named = (n: string) => ops.filter((m) => str(m.appellation).trim().toLowerCase() === n.trim().toLowerCase())
  const exact = named(name)
  const found = exact.length ? exact : named(name.replace(/\s*\(.*\)\s*$/, ''))
  const codesOf = (list: typeof ops) => [...new Set(list.map((m) => CODE.exec(m.key)?.[1]).filter((c): c is string => !!c))]
  const defaults = codesOf(found.filter((m) => m.style === 'BuildingDefault'))
  const codes = exact.length && defaults.length ? defaults : codesOf(found)
  const item = (m: Json & { key: string }, code: string, suffix: string): GalleryItem | null => {
    const files = obj(m.assetList)
    const dir = str(dirs[str(m.type)])
    const at = (f: unknown) => `${ARK_MODELS}/${dir}/${encodeURIComponent(m.key)}/${encodeURIComponent(str(f))}`
    if (!dir || !str(files['.skel']) || !str(files['.atlas'])) return null
    const caption = suffix ? skinName(`char_${code}@${suffix}`) ?? str(m.skinGroupName) : 'Default'
    return model(m.key, at(files['.skel']), at(files['.atlas']), caption)
  }
  const ofCode = (prefix: string, type: string) => codes.flatMap((code) => all
    .filter((m) => m.type === type && (m.key === prefix + code || m.key.startsWith(`${prefix}${code}_`)))
    .sort((a, b) => (a.key === prefix + code ? -1 : b.key === prefix + code ? 1 : 0))
    .map((m) => item(m, code, m.key.slice(prefix.length + code.length + 1))))
  const ok = (list: (GalleryItem | null)[]) => list.filter((x): x is GalleryItem => !!x)
  return [
    { title: 'Dynamic illustrations', items: ok(ofCode('dyn_illust_', 'DynIllust')) },
    { title: 'Chibis', items: ok(ofCode('', 'Operator')) },
  ].filter((s) => s.items.length > 0)
}

let arkData: Promise<{ models: Json; skins: Json }> | null = null

export async function loadArkModels(name: string): Promise<GallerySection[]> {
  if (!arkData) {
    arkData = Promise.all([
      getJson(`${ARK_MODELS}/models_data.json`).then(obj),
      // Without English names the skins keep the models' own.
      getJson(ARK_SKINS).then(obj).catch(() => ({} as Json)),
    ]).then(([models, skins]) => ({ models, skins: obj(skins.charSkins) }))
    arkData.catch(() => { arkData = null })
  }
  const { models, skins } = await arkData
  return readArkModels(models, name, (id) => str(obj(obj(skins[id]).displaySkin).skinName) || undefined)
}
