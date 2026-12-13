// A gacha game's name, colour and banners with their pity rules, how its
// characters grow (copies or stars with shards), its skill level range
// and the player level cap. Removing a banner also removes the pulls
// logged on it, after asking.

import { useState } from 'react'
import type { GachaBanner, GachaGame, GachaUnitKind, StarScale } from '../types/gacha'
import { bannerGives, dupeScaleOf, kindsLabel, kindsOf, rarityLabel } from './roster'
import { presetOf } from './presets'
import { parseWiki, parseWikis, wikiHost, wikisOf } from './wikiImages'
import GachaImagePicker from './GachaImagePicker'
import { plural, t } from '../i18n'
import { XIcon } from '../icons'

interface Props {
  game: GachaGame
  onSave: (patch: Partial<GachaGame>) => void
  onClose: () => void
}

const num = (v: string): number | undefined => {
  const n = Math.floor(Number(v))
  return v.trim() && n > 0 ? n : undefined
}

export default function GachaEditModal({ game, onSave, onClose }: Props) {
  const [title, setTitle] = useState(game.title)
  const [color, setColor] = useState(game.color ?? '#c9a227')
  const [cover, setCover] = useState(game.cover)
  const [poster, setPoster] = useState(game.poster)
  const [wikis, setWikis] = useState<string[]>(() => { const w = wikisOf(game); return w.length ? w : [''] })
  const [banners, setBanners] = useState<GachaBanner[]>(game.banners)
  const [dupes, setDupes] = useState(game.dupeNames ?? { character: 'C', weapon: 'R' })
  const [scale, setScale] = useState(dupeScaleOf(game))
  const [stars, setStars] = useState<StarScale | undefined>(game.starScale)
  const [costs, setCosts] = useState((game.starScale?.costs ?? []).join(', '))
  const [skillMin, setSkillMin] = useState(game.skillRange ? String(game.skillRange.min) : '')
  const [skillMax, setSkillMax] = useState(game.skillRange ? String(game.skillRange.max) : '')
  const [levelMax, setLevelMax] = useState(game.playerLevelMax ? String(game.playerLevelMax) : '')
  const presetStars = presetOf(game)?.stars
  // Games without weapons (Arknights, NIKKE, Make Drama) don't show their duplicates.
  const hasWeapons = kindsOf(game).includes('weapon')

  const patch = (id: string, p: Partial<GachaBanner>) => setBanners((list) => list.map((b) => (b.id === id ? { ...b, ...p } : b)))
  const remove = (b: GachaBanner) => {
    const logged = game.pulls.filter((p) => p.bannerId === b.id).length
    if (logged > 0 && !window.confirm(plural(logged, 'Remove "{name}" and its {n} logged entry?', 'Remove "{name}" and its {n} logged entries?', { name: t(b.name) }))) return
    setBanners((list) => list.filter((x) => x.id !== b.id))
  }
  const add = () => setBanners((list) => [...list, { id: crypto.randomUUID(), name: t('New banner'), hardPity: 90, topRarity: 5, guarantee: true, minorPity: 10 }])
  // A pasted list (several lines or commas) splits into one row each.
  const setWikiAt = (i: number, v: string) => setWikis((list) => {
    const parts = /[\n,]/.test(v) ? parseWikis(v) : [v]
    return [...list.slice(0, i), ...(parts.length ? parts : ['']), ...list.slice(i + 1)]
  })
  const savedWikis = () => {
    const list = [...new Set(wikis.map(parseWiki).filter(Boolean))]
    return { wiki: list[0], wikis: list.length ? list : undefined }
  }
  // Empty skill fields mean skills have no levels; an empty cap, no cap.
  const levels = (): Partial<GachaGame> => {
    const lo = num(skillMin) ?? (skillMax.trim() ? 1 : undefined)
    const hi = num(skillMax)
    const top = num(levelMax)
    const starScale = stars ? { ...stars, shard: stars.shard.trim() || 'Shards', costs: costs.split(/[,;\s]+/).filter(Boolean).map((x) => Math.max(0, Math.floor(Number(x)) || 0)) } : undefined
    return {
      starScale,
      skillRange: lo != null && hi != null ? { min: Math.min(lo, hi), max: Math.max(lo, hi) } : undefined,
      playerLevelMax: top,
      ...(top && game.playerLevel && game.playerLevel > top ? { playerLevel: top } : {}),
    }
  }
  const save = () => {
    const ids = new Set(banners.map((b) => b.id))
    onSave({ title: title.trim() || game.title, color, cover, poster, ...savedWikis(), banners, dupeNames: { ...dupes, character: dupes.character.trim() || 'C', weapon: dupes.weapon.trim() || 'R' }, dupeScale: scale, ...levels(), pulls: game.pulls.filter((p) => ids.has(p.bannerId)) })
    onClose()
  }
  const setGrowth = (v: string) => {
    if (v === 'copies') { setStars(undefined); return }
    const next = stars ?? presetStars ?? { max: 5, shard: t('Shards'), costs: [] }
    setStars(next)
    setCosts(next.costs.join(', '))
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel gacha-edit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Edit game')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          <div className="field-row">
            <div className="field-group gacha-cover-field">
              <label>{t('Icon')}</label>
              <GachaImagePicker value={cover} kind="cover" hint={title || game.title} onChange={setCover} />
            </div>
            <div className="field-group gacha-cover-field gacha-poster-field">
              <label>{t('Cover')}</label>
              <GachaImagePicker value={poster} kind="cover" hint={`${title || game.title} poster`} onChange={setPoster} />
            </div>
            <div className="field-group">
              <label>{t('Title')}</label>
              <input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="field-group gacha-color-field">
              <label>{t('Colour')}</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
          </div>
          <div className="field-group">
            <label>{t('How characters grow')}</label>
            <div className="yesno" role="radiogroup" aria-label={t('How characters grow')}>
              <button type="button" role="radio" aria-checked={!stars} className={!stars ? 'pill active' : 'pill'} onClick={() => setGrowth('copies')}>{t('By copies')}</button>
              <button type="button" role="radio" aria-checked={!!stars} className={stars ? 'pill active' : 'pill'} onClick={() => setGrowth('stars')}>{t('By stars with shards')}</button>
            </div>
            <p className="hint">{stars
              ? t('Each character starts at its rarity and climbs a star at a time with its own shards, as in Make Drama or Blue Archive.')
              : t('Each copy raises the duplicate level (C0–C6, R1–R5…).')}</p>
          </div>
          {stars && (
            <div className="field-row">
              <div className="field-group">
                <label>{t('Top star')}</label>
                <input type="number" min={2} max={10} value={stars.max} onChange={(e) => setStars({ ...stars, max: Math.min(10, Math.max(2, Number(e.target.value) || 2)) })} />
              </div>
              <div className="field-group">
                <label>{t('Shard name')}</label>
                <input value={stars.shard} onChange={(e) => setStars({ ...stars, shard: e.target.value })} placeholder={t('e.g. Memories')} />
              </div>
              <div className="field-group">
                <label>{t('Shards per star')}</label>
                <input value={costs} onChange={(e) => setCosts(e.target.value)} placeholder="30, 80, 120, 140" />
              </div>
            </div>
          )}
          {stars && <p className="hint" style={{ marginTop: -6 }}>{t('Shards per star: what each step takes, from 1★ up, separated by commas.')}</p>}
          {(!stars || hasWeapons) && <div className="field-row">
            {!stars && <div className="field-group">
              <label>{t('Character duplicates')}</label>
              <div className="gacha-dupe-row">
                <input value={dupes.character} maxLength={3} onChange={(e) => setDupes({ ...dupes, character: e.target.value })} placeholder="C" />
                <input type="number" min={0} max={1} value={scale.character.from} onChange={(e) => setScale({ ...scale, character: { ...scale.character, from: Number(e.target.value) ? 1 : 0 } })} aria-label={t('First level')} title={t('First level')} />
                <span>–</span>
                <input type="number" min={1} max={20} value={scale.character.max} onChange={(e) => setScale({ ...scale, character: { ...scale.character, max: Math.max(1, Number(e.target.value) || 1) } })} aria-label={t('Last level')} title={t('Last level')} />
              </div>
            </div>}
            {hasWeapons && <div className="field-group">
              <label>{t('Weapon duplicates')}</label>
              <div className="gacha-dupe-row">
                <input value={dupes.weapon} maxLength={3} onChange={(e) => setDupes({ ...dupes, weapon: e.target.value })} placeholder="R" />
                <input type="number" min={0} max={1} value={scale.weapon.from} onChange={(e) => setScale({ ...scale, weapon: { ...scale.weapon, from: Number(e.target.value) ? 1 : 0 } })} aria-label={t('First level')} title={t('First level')} />
                <span>–</span>
                <input type="number" min={1} max={20} value={scale.weapon.max} onChange={(e) => setScale({ ...scale, weapon: { ...scale.weapon, max: Math.max(1, Number(e.target.value) || 1) } })} aria-label={t('Last level')} title={t('Last level')} />
              </div>
            </div>}
          </div>}
          {(!stars || hasWeapons) && <p className="hint" style={{ marginTop: -6 }}>{t('Letter and range of the duplicate level: C0–C6 for characters, R1–R5 for weapons, or whatever the game uses.')}</p>}
          <div className="field-row">
            <div className="field-group">
              <label>{t('Skill levels')}</label>
              <div className="gacha-dupe-row">
                <input type="number" min={0} value={skillMin} onChange={(e) => setSkillMin(e.target.value)} placeholder="1" aria-label={t('Lowest level')} title={t('Lowest level')} />
                <span>–</span>
                <input type="number" min={1} value={skillMax} onChange={(e) => setSkillMax(e.target.value)} placeholder="10" aria-label={t('Highest level')} title={t('Highest level')} />
              </div>
            </div>
            <div className="field-group">
              <label>{t('Top player level')}</label>
              <input type="number" min={1} value={levelMax} onChange={(e) => setLevelMax(e.target.value)} placeholder={t('No limit')} />
            </div>
          </div>
          <p className="hint" style={{ marginTop: -6 }}>{t('Skill levels: the lowest and highest a skill reaches; leave them empty if skills don\'t level. Top player level: leave it empty if the game has no cap.')}</p>
          <div className="field-group">
            <label>{t('Wiki')}</label>
            {wikis.map((w, i) => (
              <div key={i} className="gacha-wiki-input">
                <input
                  value={w && !/[/:]/.test(w) ? wikiHost(w) : w}
                  onChange={(e) => setWikiAt(i, e.target.value)}
                  onBlur={() => setWikis((list) => list.map((x, j) => (j === i ? parseWiki(x) : x)))}
                  placeholder={t('name.fandom.com or name.wiki.gg')}
                  aria-label={t('Wiki {n}', { n: i + 1 })}
                />
                {wikis.length > 1 && (
                  <button type="button" className="icon-btn" onClick={() => setWikis((list) => list.filter((_, j) => j !== i))} aria-label={t('Remove')} title={t('Remove')}><XIcon size={14} /></button>
                )}
              </div>
            ))}
            <button type="button" className="secondary-btn compact gacha-add-banner" onClick={() => setWikis((list) => [...list, ''])}>{t('+ Add wiki')}</button>
            <div className="hint gacha-wiki-help">
              <p>{t('Paste the wiki\'s address, any of its pages, or just its name. All of these work:')}</p>
              <ul>
                <li><code>genshin-impact.fandom.com</code></li>
                <li><code>https://arknights.wiki.gg/wiki/Amiya</code></li>
                <li><code>genshin-impact</code> {t('(a Fandom wiki by its name)')}</li>
              </ul>
              <p>{t('Each character\'s portrait comes from its page on the wiki, and its gallery from the "Name/Gallery" or "Name/Media" page, looked up by the exact name. Use the wiki in the language the names are in (usually English). With several wikis, what the first doesn\'t have is looked up on the next.')}</p>
            </div>
          </div>
          <div className="field-group">
            <label>{t('Banners')}</label>
            <div className="gacha-banner-rows">
              <div className="gacha-banner-row head">
                <span>{t('Name')}</span><span>{t('Hard pity')}</span><span>{t('Soft pity')}</span><span>{t('Top rarity')}</span><span>{t('Second-tier pity')}</span><span>{t('Gives')}</span><span>{t('Spark')}</span><span>{t('Per run')}</span><span>{t('50/50')}</span><span />
              </div>
              {banners.map((b) => (
                <div key={b.id} className="gacha-banner-row">
                  <input value={t(b.name)} onChange={(e) => patch(b.id, { name: e.target.value })} aria-label={t('Name')} />
                  <input type="number" min={0} value={b.hardPity} onChange={(e) => patch(b.id, { hardPity: num(e.target.value) ?? b.hardPity })} aria-label={t('Hard pity')} />
                  <input type="number" min={1} value={b.softPity ?? ''} onChange={(e) => patch(b.id, { softPity: num(e.target.value) })} placeholder="—" aria-label={t('Soft pity')} />
                  <select value={b.topRarity} onChange={(e) => patch(b.id, { topRarity: Number(e.target.value) })} aria-label={t('Top rarity')}>
                    {[4, 5, 6].map((r) => <option key={r} value={r}>{rarityLabel(game, r)}</option>)}
                  </select>
                  <input type="number" min={1} value={b.minorPity ?? ''} onChange={(e) => patch(b.id, { minorPity: num(e.target.value) })} placeholder="—" aria-label={t('Second-tier pity')} />
                  <select value={bannerGives(b)} onChange={(e) => patch(b.id, { gives: e.target.value as GachaUnitKind })} aria-label={t('Gives')}>
                    {/* Only what the game has: Arknights has no weapons. */}
                    {[...new Set([...kindsOf(game), bannerGives(b)])].map((k) => <option key={k} value={k}>{kindsLabel(k, game)}</option>)}
                  </select>
                  <input type="number" min={1} value={b.spark ?? ''} onChange={(e) => patch(b.id, { spark: num(e.target.value) })} placeholder="—" aria-label={t('Spark')} />
                  <input type="checkbox" checked={b.pityCarries === false} onChange={(e) => patch(b.id, { pityCarries: e.target.checked ? false : undefined })} aria-label={t('Per run')} title={t('Each new run of the banner starts the pity from zero')} />
                  <input type="checkbox" checked={b.guarantee} onChange={(e) => patch(b.id, { guarantee: e.target.checked })} aria-label={t('50/50')} title={t('Losing the 50/50 makes the next top pull the featured one')} />
                  <button type="button" className="icon-btn" onClick={() => remove(b)} aria-label={t('Remove')} title={t('Remove')} disabled={banners.length === 1}><XIcon size={14} /></button>
                </div>
              ))}
            </div>
            <button type="button" className="secondary-btn compact gacha-add-banner" onClick={add}>{t('+ Add banner')}</button>
            <p className="hint">{t('50/50: losing it makes the next top pull the featured one. Second-tier pity: pulls within which the rarity below the top is assured. Spark: pulls on one run after which the featured unit is yours. Per run: each new run starts the pity from zero.')}</p>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" onClick={save}>{t('Save')}</button>
        </div>
      </div>
    </div>
  )
}
