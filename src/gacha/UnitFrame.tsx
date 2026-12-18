import type { CSSProperties } from 'react'
import { t } from '../i18n'
import type { GachaGame } from '../types/gacha'
import { akClass, akElite, akPotential, EF_ELEMENT_COLOR, efClass, efElement, efPotential, frameOf, rarityColor } from './frames'
import { GameIcon } from './UnitArt'
import { levelCap, phaseOf, progressOf } from './progress'
import { presetOf } from './presets'
import { rarityLabel, type DupeLevel, type RosterEntry } from './roster'

export function Stars({ n, of }: { n: number; of?: number }) {
  return (
    <span className="unit-frame-stars" aria-hidden>
      {Array.from({ length: Math.max(n, of ?? 0) }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''}><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>
      ))}
    </span>
  )
}

interface Props {
  game: GachaGame
  entry: RosterEntry
  level: DupeLevel
}

export default function UnitFrame({ game, entry, level }: Props) {
  const frame = frameOf(game)
  const owned = entry.copies > 0
  const wanted = !owned && entry.unit?.wanted
  const title = t(presetOf(game)?.dupeTitle ?? 'Duplicate level')
  const dupe = wanted
    ? <span className="unit-frame-dupe wanted">{t('Wanted')}</span>
    : <span className={level.maxed ? 'unit-frame-dupe maxed' : 'unit-frame-dupe'} title={title}>{level.label || '–'}</span>
  const style = { '--rc': rarityColor(game, entry.rarity) } as CSSProperties
  const rank = rarityLabel(game, entry.rarity)
  const attrs = entry.unit?.info?.attributes ?? []
  const classAttr = attrs.find((a) => a.kind === 'class')
  const elementAttr = attrs.find((a) => a.kind === 'element')
  const klass = classAttr?.value
  const lv = entry.unit?.level
  const element = elementAttr?.value
  const progress = progressOf(game, entry.rarity)
  const phase = progress ? phaseOf(progress, entry.unit) : 0
  const cap = progress ? levelCap(progress, phase) : 0
  const ring = (
    <span className="unit-frame-level" title={t('Level')} style={{ '--pct': cap ? Math.min(100, ((lv ?? 1) / cap) * 100) : 0 } as CSSProperties}>
      <small>LV</small>{lv ?? 1}
    </span>
  )

  const icons = (withClass: boolean) => (
    <span className="unit-frame-icons">
      {elementAttr?.icon && <GameIcon className="unit-frame-type" src={elementAttr.icon} alt={elementAttr.value} title={elementAttr.value} />}
      {withClass && classAttr?.icon && <GameIcon className="unit-frame-type path" src={classAttr.icon} alt={classAttr.value} title={classAttr.value} />}
    </span>
  )
  const band = owned && <span className="unit-frame-band" title={t('Level')}>Lv. {lv ?? 1}</span>
  const banded = (top: JSX.Element) => (
    <>
      {top}
      {dupe}
      <span className="unit-frame-foot"><Stars n={entry.rarity} /></span>
      {band}
    </>
  )

  if (!frame) {
    return (
      <>
        <span className="gacha-unit-stars">{rank}</span>
        {wanted
          ? <span className="gacha-unit-level wanted">{t('Wanted')}</span>
          : <span className={level.maxed ? 'gacha-unit-level maxed' : 'gacha-unit-level'} title={t('Duplicate level')}>{level.label || '–'}</span>}
      </>
    )
  }

  const pieces: Record<string, JSX.Element> = {
    genshin: banded(icons(false)),
    hsr: banded(icons(true)),
    wuwa: banded(icons(false)),
    zzz: <>{icons(true)}<span className="unit-frame-rank">{rank}</span>{dupe}{band}</>,
    arknights: (
      <>
        <span className="unit-frame-head">
          {klass && <GameIcon className="unit-frame-class" src={akClass(klass)} alt={klass} title={klass} fallback={<span className="unit-frame-class" title={klass}>{klass.slice(0, 2)}</span>} />}
          <Stars n={entry.rarity} />
        </span>
        {owned && <GameIcon className="unit-frame-elite" src={akElite(phase)} alt={`${t(progress?.phase ?? 'Elite')} ${phase}`} title={`${t(progress?.phase ?? 'Elite')} ${phase}`} />}
        {wanted ? dupe : owned && level.value >= 1 && <GameIcon className="unit-frame-potential-icon" src={akPotential(Math.min(5, level.value - 1))} alt={`${title} ${level.value}`} title={`${title} ${level.value}`} />}
        <span className="unit-frame-plate">
          {owned && ring}
          <span className={entry.name.length > 18 ? 'unit-frame-name long' : 'unit-frame-name'} title={entry.name}>{entry.name}</span>
        </span>
      </>
    ),
    endfield: (
      <>
        <span className="unit-frame-head">
          {klass && <GameIcon className="unit-frame-class" src={efClass(klass)} alt={klass} title={klass} fallback={<span className="unit-frame-class" title={klass}>{klass.slice(0, 2)}</span>} />}
        </span>
        {wanted && dupe}
        <span className="unit-frame-side">
          {owned && <GameIcon className="unit-frame-potential-icon" src={efPotential(Math.min(5, Math.max(0, level.value)))} alt={`${title} ${level.value}`} title={`${title} ${level.value}`} />}
          {element && <span className="unit-frame-element" style={{ background: EF_ELEMENT_COLOR[element.toLowerCase()] }}><GameIcon src={efElement(element)} alt={element} title={element} /></span>}
        </span>
        {owned && <span className="unit-frame-lv" title={t('Level')}><small>Lv.</small>{lv ?? 1}</span>}
      </>
    ),
    nikke: (
      <>
        <span className="unit-frame-rank">{rank}</span>
        {wanted ? dupe : owned && entry.rarity === 3 && (
          <span className="unit-frame-foot right" title={`${title}: ${level.label}`}>
            <Stars n={Math.min(level.value, 3)} of={3} />
            {level.value > 3 && <b className="unit-frame-core">+{level.value - 3}</b>}
          </span>
        )}
      </>
    ),
    makedrama: (
      <>
        <span className="unit-frame-head"><Stars n={owned ? level.value : entry.rarity} of={level.max} /></span>
        {wanted && dupe}
      </>
    ),
  }

  return <span className={`unit-frame frame-${frame}${band ? ' has-band' : ''}`} style={style}>{pieces[frame]}</span>
}
