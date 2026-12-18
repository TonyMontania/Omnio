import type { CSSProperties } from 'react'
import { t } from '../i18n'
import type { GachaGame } from '../types/gacha'
import { AK_ARTS, AK_CLASS_ICON, frameOf, rarityColor } from './frames'
import { presetOf } from './presets'
import { rarityLabel, type DupeLevel, type RosterEntry } from './roster'

function Stars({ n, of }: { n: number; of?: number }) {
  return (
    <span className="unit-frame-stars" aria-hidden>
      {Array.from({ length: Math.max(n, of ?? 0) }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={i < n ? 'on' : ''}><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" /></svg>
      ))}
    </span>
  )
}

function Pips({ value, max }: { value: number; max: number }) {
  return (
    <span className="unit-frame-pips" aria-hidden>
      {Array.from({ length: max }, (_, i) => <i key={i} className={i < value ? 'on' : ''} />)}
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
  const klass = entry.unit?.info?.attributes.find((a) => a.kind === 'class')?.value
  const lv = entry.unit?.level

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
    genshin: <><span className="unit-frame-foot"><Stars n={entry.rarity} /></span>{dupe}</>,
    hsr: <><span className="unit-frame-foot"><Stars n={entry.rarity} /></span>{dupe}</>,
    wuwa: <><span className="unit-frame-foot"><Stars n={entry.rarity} /></span>{dupe}</>,
    zzz: <><span className="unit-frame-rank">{rank}</span>{dupe}</>,
    arknights: (
      <>
        <span className="unit-frame-head">
          {klass && (AK_CLASS_ICON[klass.toLowerCase()]
            ? <img className="unit-frame-class" src={`${AK_ARTS}profession_no_shadow_hub/icon_profession_${AK_CLASS_ICON[klass.toLowerCase()]}.png`} alt={klass} title={klass} />
            : <span className="unit-frame-class" title={klass}>{klass.slice(0, 2)}</span>)}
          <Stars n={entry.rarity} />
        </span>
        {wanted ? dupe : owned && level.value > 1 && <img className="unit-frame-potential-icon" src={`${AK_ARTS}potential_hub/potential_${level.value - 1}.png`} alt={`${title} ${level.value}`} title={`${title} ${level.value}`} />}
        <span className="unit-frame-plate">
          {owned && <span className="unit-frame-level" title={t('Level')}><small>LV</small>{lv ?? 1}</span>}
          <span className="unit-frame-name">{entry.name}</span>
        </span>
      </>
    ),
    endfield: (
      <>
        <span className="unit-frame-head"><Stars n={entry.rarity} /></span>
        {wanted && dupe}
        <span className="unit-frame-plate">
          {owned && <span className="unit-frame-level" title={t('Level')}><small>LV</small>{lv ?? 1}</span>}
          <span className="unit-frame-name">{entry.name}</span>
          {owned && <span className="unit-frame-pipbox" title={`${title} ${level.value}`}><Pips value={level.value} max={level.max} /></span>}
        </span>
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

  return <span className={`unit-frame frame-${frame}`} style={style}>{pieces[frame]}</span>
}
