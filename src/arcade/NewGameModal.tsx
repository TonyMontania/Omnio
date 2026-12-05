// Modal shown when the user clicks "+ Add game" on the Arcade chart.
// Collects title, cover image (optional drag-and-drop), and the game
// type (grid tracker vs simple score log). Grid axes are added later
// from the game's own detail view — this modal doesn't try to be a
// grid editor too.

import { useState } from 'react'
import type { ArcadeGame, ArcadeGameType } from '../types/arcade'
import { pickImageToDataUrl, imageDropHandlers } from '../utils/files'
import { plural, t } from '../i18n'
import { TOUHOU_TEMPLATES, gameFromTemplate } from './touhouTemplates'

interface Props {
  onCreate: (game: ArcadeGame) => void
  onClose: () => void
  /** Games already in Arcade, so templates aren't added twice. */
  existing: ArcadeGame[]
}

export default function NewGameModal({ onCreate, onClose, existing }: Props) {
  const [mode, setMode] = useState<'blank' | 'touhou'>('blank')
  const have = new Set(existing.filter((g) => g.franchise === 'Touhou Project').map((g) => g.abbreviation))
  const available = TOUHOU_TEMPLATES.filter((x) => !have.has(x.abbr))
  const [picked, setPicked] = useState<Set<string>>(() => new Set(available.map((x) => x.abbr)))
  const togglePick = (abbr: string) => setPicked((prev) => {
    const next = new Set(prev)
    if (next.has(abbr)) next.delete(abbr)
    else next.add(abbr)
    return next
  })
  const addTemplates = () => {
    const now = Date.now()
    TOUHOU_TEMPLATES.filter((x) => picked.has(x.abbr) && !have.has(x.abbr)).forEach((x, i) => {
      const g = gameFromTemplate(x.abbr, now + i)
      if (g) onCreate(g)
    })
    onClose()
  }
  const [title, setTitle] = useState('')
  const [abbreviation, setAbbreviation] = useState('')
  const [franchise, setFranchise] = useState('')
  const [logo, setLogo] = useState<string | undefined>(undefined)
  const [type, setType] = useState<ArcadeGameType>('grid')

  const submit = () => {
    const t = title.trim()
    if (!t) return
    const game: ArcadeGame = {
      id: crypto.randomUUID(),
      title: t,
      abbreviation: abbreviation.trim() || undefined,
      franchise: franchise.trim() || undefined,
      logo,
      type,
      createdAt: Date.now(),
      runs: [],
      section: '1cc',
    }
    if (type === 'grid') {
      // Seed an empty grid — the user fills characters + difficulties
      // themselves once inside the detail view.
      game.grid = { characters: [], difficulties: [], trackedFlags: ['1cc', 'no-miss', 'no-bomb'] }
    }
    onCreate(game)
    onClose()
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560, width: '92vw' }}>
        <div className="modal-header">
          <h2>{t('New arcade game')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body arcade-new-form">
          <div className="seg arcade-new-mode" role="tablist">
            <button type="button" role="tab" aria-selected={mode === 'blank'} className={mode === 'blank' ? 'on' : ''} onClick={() => setMode('blank')}>{t('Blank game')}</button>
            <button type="button" role="tab" aria-selected={mode === 'touhou'} className={mode === 'touhou' ? 'on' : ''} onClick={() => setMode('touhou')}>{t('Touhou Project')}</button>
          </div>

          {mode === 'touhou' && (
            <div className="field-group">
              <p className="hint" style={{ marginTop: 0 }}>{t('Each game comes with its shot types, difficulties and colour, and leaves out the cells it does not have. Games you already added are skipped.')}</p>
              <div className="arcade-template-bar">
                <button type="button" className="ghost-btn compact" onClick={() => setPicked(new Set(available.map((x) => x.abbr)))}>{t('All')}</button>
                <button type="button" className="ghost-btn compact" onClick={() => setPicked(new Set())}>{t('None')}</button>
              </div>
              {(['1cc', 'extra'] as const).map((section) => (
                <div key={section} className="arcade-template-group">
                  <div className="arcade-template-group-title">{section === '1cc' ? t('Main games') : t('Extra (fighting and other games)')}</div>
                  <div className="arcade-template-checks">
                    {TOUHOU_TEMPLATES.filter((x) => x.section === section).map((x) => {
                      const added = have.has(x.abbr)
                      return (
                        <label key={x.abbr} className={added ? 'added' : ''} title={x.title}>
                          <input type="checkbox" disabled={added} checked={added || picked.has(x.abbr)} onChange={() => togglePick(x.abbr)} />
                          <span>{x.abbr}</span>
                          {added && <small>{t('Added')}</small>}
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {mode === 'blank' && (<>

          <div className="field-group">
            <label>{t('Title')}</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('e.g. Perfect Cherry Blossom')} />
          </div>

          <div className="field-row">
            <div className="field-group">
              <label>{t('Abbreviation (optional)')}</label>
              <input value={abbreviation} onChange={(e) => setAbbreviation(e.target.value)} placeholder={t('e.g. PCB')} maxLength={8} />
            </div>
            <div className="field-group">
              <label>{t('Franchise (optional)')}</label>
              <input value={franchise} onChange={(e) => setFranchise(e.target.value)} placeholder={t('e.g. Touhou Project')} />
            </div>
          </div>

          <div className="field-group">
            <label>{t('Logo (optional)')}</label>
            <div
              className="arcade-cover-drop"
              {...imageDropHandlers((d) => setLogo(d))}
            >
              {logo
                ? <img src={logo} alt="" />
                : <span className="hint">{t('Drop a logo image here, or click to pick a file.')}</span>}
              <input type="file" accept="image/*" onChange={pickImageToDataUrl((d) => setLogo(d))} />
            </div>
            {logo && (
              <button type="button" className="ghost-btn" onClick={() => setLogo(undefined)}>{t('Remove logo')}</button>
            )}
          </div>

          <div className="field-group">
            <label>{t('Tracking type')}</label>
            <div className="arcade-type-picker">
              <button
                type="button"
                className={type === 'grid' ? 'arcade-type-tile active' : 'arcade-type-tile'}
                onClick={() => setType('grid')}
              >
                <span className="arcade-type-title">{t('◆ Grid tracker')}</span>
                <span className="arcade-type-desc">
                  {t('Character × difficulty chart with per-cell flag markers (1cc, no-miss, no-bomb…). You define the axes and legend inside the game.')}
                </span>
              </button>
              <button
                type="button"
                className={type === 'score' ? 'arcade-type-tile active' : 'arcade-type-tile'}
                onClick={() => setType('score')}
              >
                <span className="arcade-type-title">{t('▲ Score log')}</span>
                <span className="arcade-type-desc">
                  {t('Simple: a run log with score + flags per attempt. No grid, no axes. Best when you\'re chasing a single high score.')}
                </span>
              </button>
            </div>
          </div>

          </>)}
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          {mode === 'blank'
            ? <button type="button" className="primary-btn" disabled={!title.trim()} onClick={submit}>{t('Create')}</button>
            : <button type="button" className="primary-btn" disabled={picked.size === 0} onClick={addTemplates}>{plural([...picked].filter((a) => !have.has(a)).length, 'Add {n} game', 'Add {n} games')}</button>}
        </div>
      </div>
    </div>
  )
}
