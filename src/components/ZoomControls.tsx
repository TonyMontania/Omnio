// The zoom buttons of a viewer: out, the zoom as a percentage (a click
// goes back to fit), in.

import type { useZoomPan } from './useZoomPan'
import { t } from '../i18n'

type ZoomPan = ReturnType<typeof useZoomPan>

export default function ZoomControls({ z, max = 6, className = '' }: { z: ZoomPan; max?: number; className?: string }) {
  return (
    <span className={`zoom-controls ${className}`.trim()} role="group" aria-label={t('Zoom')} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="icon-btn" onClick={() => z.zoomAt(1 / 1.5)} disabled={!z.zoomed} title={t('Zoom out')}>−</button>
      <button type="button" className="zoom-level" onClick={z.reset} disabled={!z.zoomed} title={t('Fit')}>{Math.round(z.zoom.scale * 100)}%</button>
      <button type="button" className="icon-btn" onClick={() => z.zoomAt(1.5)} disabled={z.zoom.scale >= max} title={t('Zoom in')}>+</button>
    </span>
  )
}
