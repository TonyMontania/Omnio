import type { CSSProperties } from 'react'
import type { GachaGame, GachaUnit } from '../types/gacha'
import { t } from '../i18n'
import { akElite, akPotential, efElite, efPotential } from './frames'
import { fitLevel, levelCap, phaseOf, progressOf } from './progress'
import { dupeLevel, type RosterEntry } from './roster'
import { presetOf } from './presets'
import { GameIcon } from './UnitArt'

interface Props {
  game: GachaGame
  entry: RosterEntry
  onPatch: (patch: Partial<GachaUnit>) => void
}

const PHASE_SHORT: Record<string, string> = { Elite: 'E', Ascension: 'A', Promotion: 'P' }

function phaseIcon(game: GachaGame, n: number): string | undefined {
  if (game.preset === 'arknights') return n <= 2 ? akElite(n) : undefined
  if (game.preset === 'endfield') return efElite(n)
  return undefined
}

function dupeIcon(game: GachaGame, value: number): string | undefined {
  if (game.preset === 'arknights') return value >= 1 ? akPotential(Math.min(5, value - 1)) : undefined
  if (game.preset === 'endfield') return efPotential(Math.min(5, Math.max(0, value)))
  return undefined
}

export default function UnitProgress({ game, entry, onPatch }: Props) {
  const progress = progressOf(game, entry.rarity)
  if (!progress || entry.copies === 0 || entry.kind !== 'character') return null
  const unit = entry.unit
  const phase = phaseOf(progress, unit)
  const cap = levelCap(progress, phase)
  const level = Math.min(unit?.level ?? 1, cap)
  const setLevel = (n: number) => onPatch({ level: fitLevel(progress, phase, n), elite: phase })
  const setPhase = (n: number) => onPatch({ elite: n, level: fitLevel(progress, n, level) })
  const lv = dupeLevel(game, entry)
  const dupe = dupeIcon(game, lv.value)
  const short = PHASE_SHORT[progress.phase] ?? ''

  return (
    <div className="unit-progress">
      <div className="unit-progress-level">
        <span className="unit-progress-ring" style={{ '--pct': (level / cap) * 100 } as CSSProperties}>
          <small>LV</small>
          <input type="number" min={1} max={cap} value={level} onChange={(e) => setLevel(Number(e.target.value))} aria-label={t('Level')} />
        </span>
        <span className="unit-progress-cap">/{cap}</span>
        <span className="unit-progress-steps">
          <button type="button" className="icon-btn" disabled={level <= 1} onClick={() => setLevel(level - 1)} aria-label={t('One level less')} title={t('One level less')}>−</button>
          <button type="button" className="icon-btn" disabled={level >= cap} onClick={() => setLevel(level + 1)} aria-label={t('One level more')} title={t('One level more')}>+</button>
          <button type="button" className="secondary-btn compact" disabled={level >= cap} onClick={() => setLevel(cap)}>{t('Max')}</button>
        </span>
      </div>
      <div className="unit-progress-row">
        <span className="unit-progress-label">{t(progress.phase)}</span>
        <div className="unit-progress-phases" role="radiogroup" aria-label={t(progress.phase)}>
          {progress.caps.map((c, n) => {
            const icon = phaseIcon(game, n)
            return (
              <button key={n} type="button" role="radio" aria-checked={n === phase} className={n === phase ? 'on' : n < phase ? 'done' : ''} onClick={() => setPhase(n)} title={t('{phase} {n} · up to Lv. {cap}', { phase: t(progress.phase), n, cap: c })}>
                <GameIcon src={icon} alt="" fallback={<b>{short}{n}</b>} />
              </button>
            )
          })}
        </div>
      </div>
      <div className="unit-progress-row">
        <span className="unit-progress-label">{t(presetOf(game)?.dupeTitle ?? 'Duplicates')}</span>
        <span className="unit-progress-dupe">
          <GameIcon src={dupe} alt="" className="unit-progress-dupe-icon" />
          <strong className={lv.maxed ? 'maxed' : ''}>{lv.label || '–'}</strong>
        </span>
      </div>
    </div>
  )
}
