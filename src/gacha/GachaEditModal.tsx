// A gacha game's name, colour and banners with their pity rules. Removing
// a banner also removes the pulls logged on it, after asking.

import { useState } from 'react'
import type { GachaBanner, GachaGame, GachaUnitKind } from '../types/gacha'
import { bannerGives } from './roster'
import { parseWiki, wikiHost, wikiOf } from './wikiImages'
import { dupeScaleOf } from './roster'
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
  const [wiki, setWiki] = useState(wikiOf(game) ?? '')
  const [banners, setBanners] = useState<GachaBanner[]>(game.banners)
  const [dupes, setDupes] = useState(game.dupeNames ?? { character: 'C', weapon: 'R' })
  const [scale, setScale] = useState(dupeScaleOf(game))

  const patch = (id: string, p: Partial<GachaBanner>) => setBanners((list) => list.map((b) => (b.id === id ? { ...b, ...p } : b)))
  const remove = (b: GachaBanner) => {
    const logged = game.pulls.filter((p) => p.bannerId === b.id).length
    if (logged > 0 && !window.confirm(plural(logged, 'Remove "{name}" and its {n} logged entry?', 'Remove "{name}" and its {n} logged entries?', { name: t(b.name) }))) return
    setBanners((list) => list.filter((x) => x.id !== b.id))
  }
  const add = () => setBanners((list) => [...list, { id: crypto.randomUUID(), name: t('New banner'), hardPity: 90, topRarity: 5, guarantee: true, minorPity: 10 }])
  const save = () => {
    const ids = new Set(banners.map((b) => b.id))
    onSave({ title: title.trim() || game.title, color, cover, wiki: parseWiki(wiki) || undefined, banners, dupeNames: { ...dupes, character: dupes.character.trim() || 'C', weapon: dupes.weapon.trim() || 'R' }, dupeScale: scale, pulls: game.pulls.filter((p) => ids.has(p.bannerId)) })
    onClose()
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
              <label>{t('Image')}</label>
              <GachaImagePicker value={cover} kind="cover" hint={title || game.title} onChange={setCover} />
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
          <div className="field-row">
            <div className="field-group">
              <label>{t('Character duplicates')}</label>
              <div className="gacha-dupe-row">
                <input value={dupes.character} maxLength={3} onChange={(e) => setDupes({ ...dupes, character: e.target.value })} placeholder="C" />
                <input type="number" min={0} max={1} value={scale.character.from} onChange={(e) => setScale({ ...scale, character: { ...scale.character, from: Number(e.target.value) ? 1 : 0 } })} aria-label={t('First level')} title={t('First level')} />
                <span>–</span>
                <input type="number" min={1} max={20} value={scale.character.max} onChange={(e) => setScale({ ...scale, character: { ...scale.character, max: Math.max(1, Number(e.target.value) || 1) } })} aria-label={t('Last level')} title={t('Last level')} />
              </div>
            </div>
            <div className="field-group">
              <label>{t('Weapon duplicates')}</label>
              <div className="gacha-dupe-row">
                <input value={dupes.weapon} maxLength={3} onChange={(e) => setDupes({ ...dupes, weapon: e.target.value })} placeholder="R" />
                <input type="number" min={0} max={1} value={scale.weapon.from} onChange={(e) => setScale({ ...scale, weapon: { ...scale.weapon, from: Number(e.target.value) ? 1 : 0 } })} aria-label={t('First level')} title={t('First level')} />
                <span>–</span>
                <input type="number" min={1} max={20} value={scale.weapon.max} onChange={(e) => setScale({ ...scale, weapon: { ...scale.weapon, max: Math.max(1, Number(e.target.value) || 1) } })} aria-label={t('Last level')} title={t('Last level')} />
              </div>
            </div>
          </div>
          <p className="hint" style={{ marginTop: -6 }}>{t('Letter and range of the duplicate level: C0–C6 for characters, R1–R5 for weapons, or whatever the game uses.')}</p>
          <div className="field-group">
            <label>{t('Wiki')}</label>
            <div className="gacha-wiki-input">
              <input value={wiki ? wikiHost(wiki) : ''} onChange={(e) => setWiki(e.target.value)} onBlur={() => setWiki(parseWiki(wiki))} placeholder="genshin-impact.fandom.com" />
            </div>
            <p className="hint">{t('Portraits are looked up there by name. Paste the wiki\'s address or just its name.')}</p>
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
                  <input type="number" min={1} value={b.hardPity} onChange={(e) => patch(b.id, { hardPity: num(e.target.value) ?? b.hardPity })} aria-label={t('Hard pity')} />
                  <input type="number" min={1} value={b.softPity ?? ''} onChange={(e) => patch(b.id, { softPity: num(e.target.value) })} placeholder="—" aria-label={t('Soft pity')} />
                  <select value={b.topRarity} onChange={(e) => patch(b.id, { topRarity: Number(e.target.value) })} aria-label={t('Top rarity')}>
                    {[4, 5, 6].map((r) => <option key={r} value={r}>{r}★</option>)}
                  </select>
                  <input type="number" min={1} value={b.minorPity ?? ''} onChange={(e) => patch(b.id, { minorPity: num(e.target.value) })} placeholder="—" aria-label={t('Second-tier pity')} />
                  <select value={bannerGives(b)} onChange={(e) => patch(b.id, { gives: e.target.value as GachaUnitKind })} aria-label={t('Gives')}>
                    <option value="character">{t('Characters')}</option>
                    <option value="weapon">{t('Weapons')}</option>
                    {(game.preset === 'zzz' || bannerGives(b) === 'bangboo') && <option value="bangboo">{t('Bangboo')}</option>}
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
