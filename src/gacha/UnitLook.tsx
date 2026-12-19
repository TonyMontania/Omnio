import { useEffect, useState } from 'react'
import type { GachaGame, GachaUnit } from '../types/gacha'
import { t } from '../i18n'
import { akPortraits, ownPortrait } from './frames'
import { loadArkSkins, type ArkSkin } from './models'
import UnitArt from './UnitArt'
import FocusEditor from './FocusEditor'

interface Props {
  game: GachaGame
  unit?: GachaUnit
  onPatch: (patch: Partial<GachaUnit>) => void
  onGallery?: () => void
}

export default function UnitLook({ game, unit, onPatch, onGallery }: Props) {
  const charId = game.preset === 'arknights' && unit?.sourceId?.startsWith('char_') ? unit.sourceId : undefined
  const [skins, setSkins] = useState<ArkSkin[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!charId) return
    let live = true
    setSkins(null)
    setError('')
    loadArkSkins(charId).then((list) => { if (live) setSkins(list) }, (e: unknown) => { if (live) setError(e instanceof Error ? e.message : String(e)) })
    return () => { live = false }
  }, [charId])

  const custom = !!ownPortrait(game, unit)
  const changed = custom || !!unit?.skin
  const reset = () => onPatch({ skin: undefined, portraitPicked: undefined, portraitFocus: undefined, portrait: custom ? undefined : unit?.portrait })
  const current = unit?.skin ?? (charId ? `${charId}_${(unit?.elite ?? 0) >= 2 ? 2 : 1}` : undefined)

  return (
    <section className="gacha-card unit-look">
      <div className="gacha-section-head">
        <h3 className="gacha-card-title">{t('Card image')}</h3>
        {changed && <button type="button" className="secondary-btn compact" onClick={reset}>{t('Back to the default')}</button>}
      </div>
      {charId && (
        error
          ? <p className="gacha-import-error">{t('Couldn\'t load the outfits: {error}', { error: t(error) })}</p>
          : !skins
            ? <p className="hint">{t('Loading the outfits…')}</p>
            : (
              <ul className="unit-look-grid">
                {skins.map((s) => {
                  const label = s.name === 'Default' || s.name === 'Elite 2' ? t(s.name) : s.name
                  return (
                  <li key={s.id}>
                    <button type="button" className={!custom && s.id === current ? 'unit-look-item on' : 'unit-look-item'} aria-pressed={!custom && s.id === current} onClick={() => onPatch({ skin: s.id === `${charId}_1` ? undefined : s.id, portraitPicked: undefined, portraitFocus: undefined, portrait: custom ? undefined : unit?.portrait })} title={label}>
                      <UnitArt srcs={akPortraits(charId!, s.id)} fallback={<span className="unit-look-missing">{label}</span>} />
                      <span className="unit-look-caption">{label}</span>
                    </button>
                  </li>
                  )
                })}
              </ul>
            )
      )}
      {custom && unit?.portrait && (
        <FocusEditor game={game} src={unit.portrait} rarity={unit.rarity} focus={unit.portraitFocus} onChange={(portraitFocus) => onPatch({ portraitFocus })} />
      )}
      <p className="hint">
        {charId ? t('Pick an outfit, or any picture of the gallery with "Use as card image".') : t('Use any picture of the gallery with "Use as card image", or set your own with the pencil.')}
        {onGallery && <> <button type="button" className="gacha-link" onClick={onGallery}>{t('Open the gallery')}</button></>}
      </p>
    </section>
  )
}
