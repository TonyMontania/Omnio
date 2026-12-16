// The PCGamingWiki entry of Fetch metadata for games: the same save
// locations panel as the Play & achievements tab, in a window that
// searches as soon as it opens.

import { useEffect } from 'react'
import { t } from '../../i18n'
import PcgwSavePaths from './PcgwSavePaths'

interface Props {
  gameTitle: string
  pcgwPage?: string
  onPageMatched: (pageName: string | undefined) => void
  onClose: () => void
}

export default function PcgwFetcher({ gameTitle, pcgwPage, onPageMatched, onClose }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div className="modal-overlay">
      <div className="modal-panel fetch-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('PCGamingWiki')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          {!gameTitle.trim()
            ? <p className="hint">{t('Give the game a title first')}</p>
            : <PcgwSavePaths gameTitle={gameTitle} pcgwPage={pcgwPage} onPageMatched={onPageMatched} autoSearch />}
        </div>
        <div className="modal-footer">
          <button type="button" className="primary-btn" onClick={onClose}>{t('Done')}</button>
        </div>
      </div>
    </div>
  )
}
