import { useEffect, type ReactNode } from 'react'
import { t } from '../../i18n'

interface Props {
  title: string
  onClose: () => void
  onDone?: () => void
  saving?: boolean
  wide?: boolean
  footer?: ReactNode
  children: ReactNode
}

export default function FetchWindow({ title, onClose, onDone, saving, wide, footer, children }: Props) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  return (
    <div className="modal-overlay">
      <div className={wide ? 'modal-panel fetch-modal wide' : 'modal-panel fetch-modal'} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">{children}</div>
        <div className="modal-footer">
          {footer}
          <button type="button" className="primary-btn" onClick={onDone ?? onClose} disabled={saving}>{saving ? t('Saving…') : t('Done')}</button>
        </div>
      </div>
    </div>
  )
}
