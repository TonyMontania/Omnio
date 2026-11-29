// A game's details beyond its title: abbreviation, franchise (used to
// group the Arcade page), main chart or Extra, number in its series and
// release date (used to sort), and the colour of cleared cells.

import { t } from '../i18n'
import type { ArcadeGame } from '../types/arcade'

interface Props {
  game: ArcadeGame
  /** Franchises already used, offered as suggestions. */
  franchises: string[]
  onUpdate: (patch: Partial<ArcadeGame>) => void
  onClose: () => void
}

export default function ArcadeInfoModal({ game, franchises, onUpdate, onClose }: Props) {
  const text = (key: 'abbreviation' | 'franchise' | 'number' | 'releaseDate') => ({
    value: game[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => onUpdate({ [key]: e.target.value.trim() ? e.target.value : undefined }),
  })
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel arcade-info-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Details')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          <div className="field-row">
            <div className="field-group">
              <label>{t('Franchise')}</label>
              <input {...text('franchise')} list="arcade-franchises" placeholder={t('e.g. Touhou Project')} />
              <datalist id="arcade-franchises">{franchises.map((f) => <option key={f} value={f} />)}</datalist>
            </div>
            <div className="field-group">
              <label>{t('Abbreviation')}</label>
              <input {...text('abbreviation')} maxLength={8} placeholder={t('e.g. PCB')} />
            </div>
          </div>
          <div className="field-row">
            <div className="field-group">
              <label>{t('Number in the series')}</label>
              <input {...text('number')} placeholder={t('e.g. 6 or 12.5')} />
            </div>
            <div className="field-group">
              <label>{t('Release date')}</label>
              <input {...text('releaseDate')} placeholder={t('YYYY or YYYY-MM-DD')} />
            </div>
          </div>
          {game.type === 'grid' && (
            <div className="field-row">
              <div className="field-group">
                <label>{t('Section')}</label>
                <div className="seg arcade-section-seg" role="tablist">
                  <button type="button" role="tab" aria-selected={game.section !== 'extra'} className={game.section !== 'extra' ? 'on' : ''} onClick={() => onUpdate({ section: '1cc' })}>{t('Main chart')}</button>
                  <button type="button" role="tab" aria-selected={game.section === 'extra'} className={game.section === 'extra' ? 'on' : ''} onClick={() => onUpdate({ section: 'extra' })}>{t('Extra')}</button>
                </div>
              </div>
              <div className="field-group">
                <label>{t('Colour of cleared cells')}</label>
                <div className="arcade-cell-colors">
                  <input type="color" value={game.color ?? '#7f7f7f'} onChange={(e) => onUpdate({ color: e.target.value })} aria-label={t('Colour of cleared cells')} />
                  {game.color && <button type="button" className="ghost-btn compact" onClick={() => onUpdate({ color: undefined })}>{t('Use the theme colour')}</button>}
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button type="button" className="primary-btn" onClick={onClose}>{t('Done')}</button>
        </div>
      </div>
    </div>
  )
}
